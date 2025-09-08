from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, date, timezone
from dateutil.relativedelta import relativedelta


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Helper functions for date serialization
def prepare_for_mongo(data):
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, date) and not isinstance(value, datetime):
                data[key] = value.isoformat()
            elif isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def parse_from_mongo(item):
    if isinstance(item, dict):
        for key, value in item.items():
            if isinstance(value, str) and key in ['birth_date', 'target_date', 'event_date']:
                try:
                    if 'T' in value:  # datetime
                        item[key] = datetime.fromisoformat(value.replace('Z', '+00:00')).date()
                    else:  # date
                        item[key] = datetime.fromisoformat(value).date()
                except:
                    pass
    return item


# Define Models
class UserProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    birth_date: date
    life_expectancy: int = 90
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserProfileCreate(BaseModel):
    birth_date: date
    life_expectancy: int = 90

class FutureGoal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    target_date: date
    color: Optional[str] = "#3B82F6"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FutureGoalCreate(BaseModel):
    title: str
    target_date: date
    color: Optional[str] = "#3B82F6"

class LifeEvent(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    event_date: date
    description: Optional[str] = ""
    category: Optional[str] = "general"
    color: Optional[str] = "#10B981"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LifeEventCreate(BaseModel):
    title: str
    event_date: date
    description: Optional[str] = ""
    category: Optional[str] = "general"
    color: Optional[str] = "#10B981"

class WeekInfo(BaseModel):
    week_number: int
    is_lived: bool
    age_at_week: float
    events: List[LifeEvent] = []
    goals: List[FutureGoal] = []


# User Profile Routes
@api_router.post("/profile", response_model=UserProfile)
async def create_user_profile(profile: UserProfileCreate):
    # Check if profile already exists
    existing = await db.user_profiles.find_one()
    if existing:
        raise HTTPException(status_code=400, detail="User profile already exists")
    
    profile_dict = profile.dict()
    profile_obj = UserProfile(**profile_dict)
    profile_data = prepare_for_mongo(profile_obj.dict())
    await db.user_profiles.insert_one(profile_data)
    return profile_obj

@api_router.get("/profile", response_model=Optional[UserProfile])
async def get_user_profile():
    profile = await db.user_profiles.find_one()
    if not profile:
        return None
    profile = parse_from_mongo(profile)
    return UserProfile(**profile)

@api_router.put("/profile", response_model=UserProfile)
async def update_user_profile(profile: UserProfileCreate):
    existing = await db.user_profiles.find_one()
    if not existing:
        raise HTTPException(status_code=404, detail="User profile not found")
    
    profile_dict = profile.dict()
    profile_obj = UserProfile(id=existing["id"], **profile_dict)
    profile_data = prepare_for_mongo(profile_obj.dict())
    await db.user_profiles.replace_one({"id": existing["id"]}, profile_data)
    return profile_obj


# Future Goals Routes
@api_router.post("/goals", response_model=FutureGoal)
async def create_goal(goal: FutureGoalCreate):
    goal_dict = goal.dict()
    goal_obj = FutureGoal(**goal_dict)
    goal_data = prepare_for_mongo(goal_obj.dict())
    await db.future_goals.insert_one(goal_data)
    return goal_obj

@api_router.get("/goals", response_model=List[FutureGoal])
async def get_goals():
    goals = await db.future_goals.find().to_list(1000)
    return [FutureGoal(**parse_from_mongo(goal)) for goal in goals]

@api_router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str):
    result = await db.future_goals.delete_one({"id": goal_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Goal not found")
    return {"message": "Goal deleted"}


# Life Events Routes
@api_router.post("/events", response_model=LifeEvent)
async def create_event(event: LifeEventCreate):
    event_dict = event.dict()
    event_obj = LifeEvent(**event_dict)
    event_data = prepare_for_mongo(event_obj.dict())
    await db.life_events.insert_one(event_data)
    return event_obj

@api_router.get("/events", response_model=List[LifeEvent])
async def get_events():
    events = await db.life_events.find().to_list(1000)
    return [LifeEvent(**parse_from_mongo(event)) for event in events]

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str):
    result = await db.life_events.delete_one({"id": event_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"message": "Event deleted"}


# Life in Weeks Calculation
@api_router.get("/weeks-data")
async def get_weeks_data():
    profile = await db.user_profiles.find_one()
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")
    
    profile = parse_from_mongo(profile)
    birth_date = profile["birth_date"]
    life_expectancy = profile["life_expectancy"]
    
    # Get all events and goals
    events = await db.life_events.find().to_list(1000)
    goals = await db.future_goals.find().to_list(1000)
    
    events = [parse_from_mongo(event) for event in events]
    goals = [parse_from_mongo(goal) for goal in goals]
    
    # Calculate weeks data
    today = date.today()
    total_weeks = life_expectancy * 52
    weeks_lived = (today - birth_date).days // 7
    
    weeks_data = []
    for week_num in range(total_weeks):
        week_date = birth_date + relativedelta(weeks=week_num)
        is_lived = week_date <= today
        age_at_week = week_num / 52.0
        
        # Find events for this week
        week_events = []
        for event in events:
            event_week = (event["event_date"] - birth_date).days // 7
            if event_week == week_num:
                week_events.append(LifeEvent(**event))
        
        # Find goals for this week
        week_goals = []
        for goal in goals:
            goal_week = (goal["target_date"] - birth_date).days // 7
            if goal_week == week_num:
                week_goals.append(FutureGoal(**goal))
        
        weeks_data.append({
            "week_number": week_num,
            "is_lived": is_lived,
            "age_at_week": age_at_week,
            "events": week_events,
            "goals": week_goals
        })
    
    return {
        "weeks_data": weeks_data,
        "total_weeks": total_weeks,
        "weeks_lived": weeks_lived,
        "birth_date": birth_date.isoformat(),
        "life_expectancy": life_expectancy
    }


# Goal countdown calculation
@api_router.get("/goal-countdowns")
async def get_goal_countdowns():
    goals = await db.future_goals.find().to_list(1000)
    goals = [parse_from_mongo(goal) for goal in goals]
    
    today = date.today()
    countdowns = []
    
    for goal in goals:
        target_date = goal["target_date"]
        if target_date > today:
            diff = relativedelta(target_date, today)
            days_remaining = (target_date - today).days
            
            countdown = {
                "goal_id": goal["id"],
                "title": goal["title"],
                "target_date": target_date.isoformat(),
                "color": goal["color"],
                "years": diff.years,
                "months": diff.months,
                "weeks": days_remaining // 7,
                "days": days_remaining % 7,
                "total_days": days_remaining
            }
            countdowns.append(countdown)
    
    return countdowns


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()