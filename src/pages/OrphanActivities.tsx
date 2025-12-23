import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, RefreshCw, Store, Wrench, AlertTriangle, CheckCircle, Search } from 'lucide-react';
import { getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, deleteDoc, doc } from 'firebase/firestore';

interface OrphanActivity {
  id: string;
  type: 'restaurant' | 'service';
  name: string;
  email: string;
  hasOwner: boolean;
  ownerRole: string | null;
  ownerId: string | null;
  createdAt?: Date;
  isActive?: boolean;
  isApproved?: boolean;
}

export default function OrphanActivities() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [orphanActivities, setOrphanActivities] = useState<OrphanActivity[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'restaurants' | 'services' | 'orphans'>('all');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = async () => {
    setLoading(true);
    try {
      const app = getApp();
      const db = getFirestore(app);

      // Carica tutti gli utenti per verificare i proprietari
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersMap = new Map<string, { role: string; email: string }>();
      usersSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        usersMap.set(docSnap.id, { role: data.role || 'user', email: data.email || '' });
        // Mappa anche per email
        if (data.email) {
          usersMap.set(data.email.toLowerCase(), { role: data.role || 'user', email: data.email });
        }
      });

      const activities: OrphanActivity[] = [];

      // Carica ristoranti dalla collection pubblica
      const restaurantsSnapshot = await getDocs(collection(db, 'restaurants'));
      restaurantsSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const ownerId = data.ownerId;
        const ownerEmail = data.email?.toLowerCase();
        
        // Verifica se il proprietario esiste e ha ancora il ruolo restaurant
        let hasOwner = false;
        let ownerRole: string | null = null;
        
        if (ownerId && usersMap.has(ownerId)) {
          const owner = usersMap.get(ownerId)!;
          hasOwner = owner.role === 'restaurant';
          ownerRole = owner.role;
        } else if (ownerEmail && usersMap.has(ownerEmail)) {
          const owner = usersMap.get(ownerEmail)!;
          hasOwner = owner.role === 'restaurant';
          ownerRole = owner.role;
        }

        activities.push({
          id: docSnap.id,
          type: 'restaurant',
          name: data.name || 'Ristorante senza nome',
          email: data.email || '',
          hasOwner,
          ownerRole,
          ownerId: ownerId || null,
          createdAt: data.createdAt?.toDate?.() || undefined,
          isActive: data.isActive,
          isApproved: data.isApproved,
        });
      });

      // Carica service providers dalla collection pubblica
      const serviceProvidersSnapshot = await getDocs(collection(db, 'serviceProviders'));
      serviceProvidersSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const ownerId = docSnap.id; // Per i service providers, l'ID del documento è l'ID dell'utente
        
        // Verifica se il proprietario esiste e ha ancora il ruolo service_provider
        let hasOwner = false;
        let ownerRole: string | null = null;
        
        if (usersMap.has(ownerId)) {
          const owner = usersMap.get(ownerId)!;
          hasOwner = owner.role === 'service_provider';
          ownerRole = owner.role;
        }

        activities.push({
          id: docSnap.id,
          type: 'service',
          name: data.serviceName || data.businessName || 'Servizio senza nome',
          email: data.email || '',
          hasOwner,
          ownerRole,
          ownerId: ownerId,
          createdAt: data.createdAt?.toDate?.() || undefined,
          isActive: data.isActive,
          isApproved: data.isApproved,
        });
      });

      setOrphanActivities(activities);
    } catch (error) {
      console.error('Error loading activities:', error);
      setMessage({ type: 'error', text: 'Errore nel caricamento delle attività' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (activity: OrphanActivity) => {
    if (!confirm(`Sei sicuro di voler eliminare "${activity.name}"? Questa azione è irreversibile.`)) {
      return;
    }

    setDeleting(activity.id);
    try {
      const app = getApp();
      const db = getFirestore(app);

      if (activity.type === 'restaurant') {
        await deleteDoc(doc(db, 'restaurants', activity.id));
      } else {
        await deleteDoc(doc(db, 'serviceProviders', activity.id));
      }

      setOrphanActivities(prev => prev.filter(a => a.id !== activity.id));
      setMessage({ type: 'success', text: `"${activity.name}" eliminato con successo` });
      
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Error deleting activity:', error);
      setMessage({ type: 'error', text: `Errore nell'eliminazione di "${activity.name}"` });
    } finally {
      setDeleting(null);
    }
  };

  const filteredActivities = orphanActivities.filter(activity => {
    // Filtro per tipo
    if (filter === 'restaurants' && activity.type !== 'restaurant') return false;
    if (filter === 'services' && activity.type !== 'service') return false;
    if (filter === 'orphans' && activity.hasOwner) return false;

    // Filtro per ricerca
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      return (
        activity.name.toLowerCase().includes(search) ||
        activity.email.toLowerCase().includes(search)
      );
    }

    return true;
  });

  const orphanCount = orphanActivities.filter(a => !a.hasOwner).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/superuser')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-700"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">🔍 Gestione Attività</h1>
              <p className="text-sm text-gray-500">
                Visualizza e gestisci tutte le attività pubblicate (ristoranti e servizi)
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Message */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
            {message.text}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Store className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orphanActivities.filter(a => a.type === 'restaurant').length}</p>
                <p className="text-sm text-gray-500">Ristoranti</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <Wrench className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orphanActivities.filter(a => a.type === 'service').length}</p>
                <p className="text-sm text-gray-500">Servizi</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orphanCount}</p>
                <p className="text-sm text-gray-500">Orfane</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orphanActivities.filter(a => a.hasOwner).length}</p>
                <p className="text-sm text-gray-500">Con proprietario</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Cerca per nome o email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'all' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Tutte ({orphanActivities.length})
              </button>
              <button
                onClick={() => setFilter('restaurants')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'restaurants' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                🍽️ Ristoranti
              </button>
              <button
                onClick={() => setFilter('services')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'services' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                🔧 Servizi
              </button>
              <button
                onClick={() => setFilter('orphans')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'orphans' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ⚠️ Orfane ({orphanCount})
              </button>
              <button
                onClick={loadActivities}
                disabled={loading}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors text-gray-700"
              >
                <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Activities List */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">Caricamento attività...</p>
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="p-12 text-center">
              <AlertTriangle className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">Nessuna attività trovata</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stato Proprietario</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stato</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Azioni</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredActivities.map((activity) => (
                  <tr key={`${activity.type}-${activity.id}`} className={!activity.hasOwner ? 'bg-red-50' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                        activity.type === 'restaurant' 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {activity.type === 'restaurant' ? '🍽️ Ristorante' : '🔧 Servizio'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{activity.name}</div>
                      <div className="text-xs text-gray-500">ID: {activity.id.substring(0, 12)}...</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {activity.email || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {activity.hasOwner ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3" />
                          {activity.ownerRole}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <AlertTriangle className="w-3 h-3" />
                          Orfana {activity.ownerRole ? `(era: ${activity.ownerRole})` : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-1">
                        {activity.isActive && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Attivo
                          </span>
                        )}
                        {activity.isApproved && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            Approvato
                          </span>
                        )}
                        {!activity.isActive && !activity.isApproved && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            Inattivo
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleDelete(activity)}
                        disabled={deleting === activity.id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                      >
                        {deleting === activity.id ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                        Elimina
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Info Box */}
        <div className="mt-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-amber-800">Informazioni sulle attività orfane</h4>
              <p className="text-sm text-amber-700 mt-1">
                Le attività "orfane" sono ristoranti o servizi che appaiono nella home degli utenti ma il cui 
                proprietario non ha più il ruolo corrispondente (es. è stato rimosso o convertito in utente normale).
                Puoi eliminarle manualmente da questa pagina per pulire la home degli utenti.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
