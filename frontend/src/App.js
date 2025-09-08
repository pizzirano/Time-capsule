import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Calendar, Target, BookOpen, Plus, X, Clock, User } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [userProfile, setUserProfile] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [weeksData, setWeeksData] = useState(null);
  const [goals, setGoals] = useState([]);
  const [events, setEvents] = useState([]);
  const [goalCountdowns, setGoalCountdowns] = useState([]);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [profileForm, setProfileForm] = useState({
    birth_date: "",
    life_expectancy: 90
  });
  const [goalForm, setGoalForm] = useState({
    title: "",
    target_date: "",
    color: "#3B82F6"
  });
  const [eventForm, setEventForm] = useState({
    title: "",
    event_date: "",
    description: "",
    category: "general",
    color: "#10B981"
  });

  // Load initial data
  useEffect(() => {
    loadData();
    const interval = setInterval(loadGoalCountdowns, 60000); // Update countdowns every minute
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [profileRes, goalsRes, eventsRes] = await Promise.all([
        axios.get(`${API}/profile`),
        axios.get(`${API}/goals`),
        axios.get(`${API}/events`)
      ]);

      setUserProfile(profileRes.data);
      setGoals(goalsRes.data);
      setEvents(eventsRes.data);

      if (profileRes.data) {
        loadWeeksData();
        loadGoalCountdowns();
      } else {
        setShowProfileModal(true);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      if (!userProfile) {
        setShowProfileModal(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadWeeksData = async () => {
    try {
      const response = await axios.get(`${API}/weeks-data`);
      setWeeksData(response.data);
    } catch (error) {
      console.error("Error loading weeks data:", error);
    }
  };

  const loadGoalCountdowns = async () => {
    try {
      const response = await axios.get(`${API}/goal-countdowns`);
      setGoalCountdowns(response.data);
    } catch (error) {
      console.error("Error loading goal countdowns:", error);
    }
  };

  const handleCreateProfile = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/profile`, profileForm);
      setUserProfile(response.data);
      setShowProfileModal(false);
      loadWeeksData();
      loadGoalCountdowns();
    } catch (error) {
      console.error("Error creating profile:", error);
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/goals`, goalForm);
      setGoals([...goals, response.data]);
      setGoalForm({ title: "", target_date: "", color: "#3B82F6" });
      setShowGoalModal(false);
      loadWeeksData();
      loadGoalCountdowns();
    } catch (error) {
      console.error("Error creating goal:", error);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/events`, eventForm);
      setEvents([...events, response.data]);
      setEventForm({ title: "", event_date: "", description: "", category: "general", color: "#10B981" });
      setShowEventModal(false);
      loadWeeksData();
    } catch (error) {
      console.error("Error creating event:", error);
    }
  };

  const handleDeleteGoal = async (goalId) => {
    try {
      await axios.delete(`${API}/goals/${goalId}`);
      setGoals(goals.filter(g => g.id !== goalId));
      loadWeeksData();
      loadGoalCountdowns();
    } catch (error) {
      console.error("Error deleting goal:", error);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await axios.delete(`${API}/events/${eventId}`);
      setEvents(events.filter(e => e.id !== eventId));
      loadWeeksData();
    } catch (error) {
      console.error("Error deleting event:", error);
    }
  };

  const formatCountdown = (countdown) => {
    const parts = [];
    if (countdown.years > 0) parts.push(`${countdown.years}a`);
    if (countdown.months > 0) parts.push(`${countdown.months}m`);  
    if (countdown.weeks > 0) parts.push(`${countdown.weeks}sem`);
    if (countdown.days > 0) parts.push(`${countdown.days}d`);
    return parts.join(' ') || '0d';
  };

  const getWeekColor = (week) => {
    if (week.events.length > 0) return week.events[0].color;
    if (week.goals.length > 0) return week.goals[0].color;
    if (week.is_lived) return "#E5E7EB";
    return "#F9FAFB";
  };

  const getWeekBorder = (week) => {
    if (week.events.length > 0) return "2px solid " + week.events[0].color;
    if (week.goals.length > 0) return "2px solid " + week.goals[0].color;
    return "1px solid #D1D5DB";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-slate-600 text-lg">Carregando sua vida...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Header */}
      <header className="bg-white/70 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">Vida Digital</h1>
                <p className="text-sm text-slate-600">Visualize sua jornada, uma semana por vez</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowEventModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Evento</span>
              </button>
              <button
                onClick={() => setShowGoalModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <Target className="w-4 h-4" />
                <span>Meta</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Goals Countdown Section */}
        {goalCountdowns.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Suas Metas
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {goalCountdowns.map((countdown) => (
                <div key={countdown.goal_id} className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-slate-800 text-lg">{countdown.title}</h3>
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: countdown.color }}></div>
                  </div>
                  <div className="text-2xl font-bold text-slate-700 mb-2">
                    {formatCountdown(countdown)}
                  </div>
                  <div className="text-sm text-slate-600">
                    até {new Date(countdown.target_date).toLocaleDateString('pt-BR')}
                  </div>
                  <button
                    onClick={() => handleDeleteGoal(countdown.goal_id)}
                    className="mt-3 text-red-500 hover:text-red-700 text-sm"
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Life in Weeks Section */}
        {weeksData && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-800 flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Sua Vida em Semanas
                </h2>
                <p className="text-slate-600 mt-1">
                  {weeksData.weeks_lived} semanas vividas de {weeksData.total_weeks} total
                  ({Math.round((weeksData.weeks_lived / weeksData.total_weeks) * 100)}%)
                </p>
              </div>
              <button
                onClick={() => setShowProfileModal(true)}
                className="text-slate-600 hover:text-slate-800"
              >
                Editar perfil
              </button>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="grid grid-cols-52 gap-1 max-w-full overflow-auto">
                {weeksData.weeks_data.map((week) => (
                  <div
                    key={week.week_number}
                    className="aspect-square cursor-pointer rounded-sm hover:scale-110 transition-transform"
                    style={{
                      backgroundColor: getWeekColor(week),
                      border: getWeekBorder(week)
                    }}
                    onClick={() => setSelectedWeek(week)}
                    title={`Semana ${week.week_number + 1} - Idade: ${Math.floor(week.age_at_week)} anos`}
                  ></div>
                ))}
              </div>
              <div className="flex items-center justify-center space-x-6 mt-6 text-sm text-slate-600">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-slate-200 rounded-sm border border-slate-300"></div>
                  <span>Semanas vividas</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-slate-50 rounded-sm border border-slate-300"></div>
                  <span>Semanas futuras</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-emerald-500 rounded-sm border-2 border-emerald-500"></div>
                  <span>Eventos importantes</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-blue-500 rounded-sm border-2 border-blue-500"></div>
                  <span>Metas</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Events List */}
        {events.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">Eventos da Vida</h2>
            <div className="space-y-3">
              {events.map((event) => (
                <div key={event.id} className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: event.color }}></div>
                    <div>
                      <h3 className="font-medium text-slate-800">{event.title}</h3>
                      <p className="text-sm text-slate-600">{new Date(event.event_date).toLocaleDateString('pt-BR')} • {event.category}</p>
                      {event.description && <p className="text-sm text-slate-500 mt-1">{event.description}</p>}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteEvent(event.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">
              {userProfile ? "Editar Perfil" : "Configurar Perfil"}
            </h2>
            <form onSubmit={handleCreateProfile}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Data de Nascimento
                  </label>
                  <input
                    type="date"
                    value={profileForm.birth_date}
                    onChange={(e) => setProfileForm({...profileForm, birth_date: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Expectativa de Vida (anos)
                  </label>
                  <input
                    type="number"
                    value={profileForm.life_expectancy}
                    onChange={(e) => setProfileForm({...profileForm, life_expectancy: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="1"
                    max="120"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                {userProfile && (
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="px-4 py-2 text-slate-600 hover:text-slate-800"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  {userProfile ? "Atualizar" : "Criar Perfil"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Goal Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">Nova Meta</h2>
            <form onSubmit={handleCreateGoal}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Título da Meta
                  </label>
                  <input
                    type="text"
                    value={goalForm.title}
                    onChange={(e) => setGoalForm({...goalForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ex: Formar na faculdade"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Data Alvo
                  </label>
                  <input
                    type="date"
                    value={goalForm.target_date}
                    onChange={(e) => setGoalForm({...goalForm, target_date: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Cor
                  </label>
                  <input
                    type="color"
                    value={goalForm.color}
                    onChange={(e) => setGoalForm({...goalForm, color: e.target.value})}
                    className="w-full h-10 border border-slate-300 rounded-lg cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Criar Meta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Modal */}
      {showEventModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">Novo Evento</h2>
            <form onSubmit={handleCreateEvent}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Título do Evento
                  </label>
                  <input
                    type="text"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({...eventForm, title: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    placeholder="Ex: Formatura, Casamento, Viagem"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Data do Evento
                  </label>
                  <input
                    type="date"
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm({...eventForm, event_date: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Descrição (opcional)
                  </label>
                  <textarea
                    value={eventForm.description}
                    onChange={(e) => setEventForm({...eventForm, description: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    rows="3"
                    placeholder="Descreva o evento..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Categoria
                  </label>
                  <select
                    value={eventForm.category}
                    onChange={(e) => setEventForm({...eventForm, category: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  >
                    <option value="general">Geral</option>
                    <option value="education">Educação</option>
                    <option value="career">Carreira</option>
                    <option value="family">Família</option>
                    <option value="travel">Viagem</option>
                    <option value="health">Saúde</option>
                    <option value="achievement">Conquista</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Cor
                  </label>
                  <input
                    type="color"
                    value={eventForm.color}
                    onChange={(e) => setEventForm({...eventForm, color: e.target.value})}
                    className="w-full h-10 border border-slate-300 rounded-lg cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600"
                >
                  Criar Evento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Week Detail Modal */}
      {selectedWeek && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-800">
                  Semana {selectedWeek.week_number + 1}
                </h2>
                <p className="text-slate-600">
                  Idade: {Math.floor(selectedWeek.age_at_week)} anos
                </p>
              </div>
              <button
                onClick={() => setSelectedWeek(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedWeek.events.length > 0 && (
              <div className="mb-4">
                <h3 className="font-medium text-slate-800 mb-2">Eventos:</h3>
                {selectedWeek.events.map(event => (
                  <div key={event.id} className="flex items-center space-x-2 mb-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: event.color }}></div>
                    <span className="text-slate-700">{event.title}</span>
                  </div>
                ))}
              </div>
            )}

            {selectedWeek.goals.length > 0 && (
              <div className="mb-4">
                <h3 className="font-medium text-slate-800 mb-2">Metas:</h3>
                {selectedWeek.goals.map(goal => (
                  <div key={goal.id} className="flex items-center space-x-2 mb-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: goal.color }}></div>
                    <span className="text-slate-700">{goal.title}</span>
                  </div>
                ))}
              </div>
            )}

            {selectedWeek.events.length === 0 && selectedWeek.goals.length === 0 && (
              <p className="text-slate-500">
                {selectedWeek.is_lived ? "Semana vivida sem eventos marcados" : "Semana futura"}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;