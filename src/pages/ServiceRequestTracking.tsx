import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, MapPin, Bike, ChefHat, AlertCircle, User } from 'lucide-react';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { useTheme } from '../context/ThemeContext';
import { getFirebaseApp } from '../config/firebase';

type ServiceRequestStatus =
  | 'pending'
  | 'confirmed'
  | 'scheduled'
  | 'on_the_way'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

interface ServiceRequestItem {
  title?: string;
  serviceName?: string;
  price?: number;
  priceType?: 'hourly' | 'fixed' | 'starting_from';
  hours?: number;
  notes?: string;
  date?: string;
  time?: string;
}

interface ServiceRequest {
  id: string;
  providerId?: string;
  providerName?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  interventionAddress?: string;
  total?: number;
  status: ServiceRequestStatus;
  createdAt: Date;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  estimatedArrival?: Date | null;
  items: ServiceRequestItem[];
  timeline?: Record<string, any>;
  notes?: string;
}

const statusSteps: Array<{ key: ServiceRequestStatus; label: string; icon: any; description: string }> = [
  { key: 'pending', label: 'In attesa', icon: Clock, description: 'Richiesta inviata' },
  { key: 'confirmed', label: 'Confermato', icon: Check, description: 'Il provider ha accettato' },
  { key: 'scheduled', label: 'Programmato', icon: Clock, description: 'Intervento programmato' },
  { key: 'on_the_way', label: 'In arrivo', icon: Bike, description: 'Il provider è in arrivo' },
  { key: 'arrived', label: 'Arrivato', icon: MapPin, description: 'Il provider è arrivato' },
  { key: 'in_progress', label: 'In corso', icon: ChefHat, description: 'Intervento in corso' },
  { key: 'completed', label: 'Completato', icon: Check, description: 'Intervento completato' },
];

export default function ServiceRequestTracking() {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [serviceRequest, setServiceRequest] = useState<ServiceRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    if (!requestId) return;

    const app = getFirebaseApp();
    const db = getFirestore(app);
    const auth = getAuth(app);

    if (!auth.currentUser) {
      setAccessDenied(true);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(doc(db, 'serviceRequests', requestId), (docSnap) => {
      if (!docSnap.exists()) {
        setServiceRequest(null);
        setLoading(false);
        return;
      }

      const data = docSnap.data() as any;

      // Only the requester (customer) can view the tracking page
      const currentUid = auth.currentUser?.uid;
      if (!currentUid || (data.userId && data.userId !== currentUid)) {
        setAccessDenied(true);
        setServiceRequest(null);
        setLoading(false);
        return;
      }

      setAccessDenied(false);
      setServiceRequest({
        id: docSnap.id,
        providerId: data.providerId,
        providerName: data.providerName,
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
        userPhone: data.userPhone,
        interventionAddress: data.interventionAddress,
        total: data.total,
        status: (data.status || 'pending') as ServiceRequestStatus,
        createdAt: data.createdAt?.toDate?.() || new Date(),
        scheduledDate: data.scheduledDate ?? null,
        scheduledTime: data.scheduledTime ?? null,
        estimatedArrival: data.estimatedArrival?.toDate?.() || null,
        items: Array.isArray(data.items) ? data.items : [],
        timeline: data.timeline,
        notes: data.notes,
      });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [requestId]);

  const currentStepIndex = useMemo(() => {
    if (!serviceRequest) return 0;
    if (serviceRequest.status === 'cancelled') return -1;
    return statusSteps.findIndex((s) => s.key === serviceRequest.status);
  }, [serviceRequest]);

  const title = useMemo(() => {
    if (!serviceRequest?.items?.length) return 'Richiesta Servizio';
    const first = serviceRequest.items[0];
    return first.title || first.serviceName || 'Richiesta Servizio';
  }, [serviceRequest]);

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4 ${isDark ? 'border-amber-500' : 'border-blue-600'}`} />
          <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Caricamento richiesta...</p>
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <AlertCircle className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
          <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Accesso negato</h2>
          <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Il tracking è disponibile solo per chi ha richiesto il servizio.</p>
          <button
            onClick={() => navigate('/orders')}
            className={`mt-4 hover:underline ${isDark ? 'text-amber-400' : 'text-blue-600'}`}
          >
            Torna agli ordini
          </button>
        </div>
      </div>
    );
  }

  if (!serviceRequest) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <AlertCircle className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
          <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Richiesta non trovata</h2>
          <button
            onClick={() => navigate('/orders')}
            className={`hover:underline ${isDark ? 'text-amber-400' : 'text-blue-600'}`}
          >
            Torna agli ordini
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <header className={`sticky top-0 z-10 backdrop-blur-md ${isDark ? 'bg-gray-900/80 border-b border-amber-500/20' : 'bg-white/80 shadow-sm border-b border-gray-200'}`}>
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-gray-100 text-gray-600'}`}
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h1>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>#{serviceRequest.id.slice(-8).toUpperCase()}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className={`rounded-xl shadow-sm p-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
          {serviceRequest.status === 'cancelled' ? (
            <div className="text-center py-8">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-red-500/20' : 'bg-red-100'}`}>
                <AlertCircle className="w-10 h-10 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-red-600 mb-2">Richiesta Annullata</h2>
              <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>La richiesta è stata annullata</p>
            </div>
          ) : (
            <div className="relative">
              {statusSteps.map((step, index) => {
                const StepIcon = step.icon;
                const isCompleted = index < currentStepIndex;
                const isCurrent = index === currentStepIndex;
                void (index > currentStepIndex);

                return (
                  <div key={step.key} className="flex items-start mb-6 last:mb-0">
                    {index < statusSteps.length - 1 && (
                      <div
                        className={`absolute left-5 w-0.5 h-12 mt-10 ${
                          isCompleted ? 'bg-green-500' : isDark ? 'bg-gray-700' : 'bg-gray-200'
                        }`}
                        style={{ marginLeft: '-1px' }}
                      />
                    )}

                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isCompleted
                          ? 'bg-green-500 text-white'
                          : isCurrent
                          ? isDark
                            ? 'bg-amber-500 text-gray-900 animate-pulse'
                            : 'bg-blue-600 text-white animate-pulse'
                          : isDark
                            ? 'bg-gray-700 text-gray-500'
                            : 'bg-gray-200 text-gray-400'
                      }`}
                    >
                      {isCompleted ? <Check className="w-5 h-5" /> : <StepIcon className="w-5 h-5" />}
                    </div>

                    <div className="ml-4">
                      <h4
                        className={`font-medium ${
                          isCompleted || isCurrent
                            ? isDark
                              ? 'text-white'
                              : 'text-gray-900'
                            : isDark
                              ? 'text-gray-500'
                              : 'text-gray-400'
                        }`}
                      >
                        {step.label}
                      </h4>
                      <p
                        className={`text-sm ${
                          isCurrent ? (isDark ? 'text-amber-400' : 'text-blue-600') : isDark ? 'text-gray-400' : 'text-gray-500'
                        }`}
                      >
                        {step.description}
                      </p>
                      {step.key === 'scheduled' && (serviceRequest.scheduledDate || serviceRequest.scheduledTime) && (
                        <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {serviceRequest.scheduledDate ? `📅 ${serviceRequest.scheduledDate}` : ''}{' '}
                          {serviceRequest.scheduledTime ? `🕒 ${serviceRequest.scheduledTime}` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
          <h3 className={`font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Dettagli richiesta</h3>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Service Provider</p>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{serviceRequest.providerName || 'Service Provider'}</p>
              </div>
              <div>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Cliente</p>
                <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{serviceRequest.userName || 'Cliente'}</p>
              </div>
            </div>

            {serviceRequest.interventionAddress && (
              <div>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Indirizzo intervento</p>
                <p className={`font-medium flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  <MapPin className="w-4 h-4" />
                  {serviceRequest.interventionAddress}
                </p>
              </div>
            )}

            <div className={`border-t pt-4 ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <p className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Servizi</p>
              <div className="space-y-2">
                {serviceRequest.items.map((item, idx) => (
                  <div key={idx} className={`rounded-lg p-3 ${isDark ? 'bg-gray-900/40 border border-gray-700' : 'bg-gray-50 border border-gray-200'}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.title || item.serviceName || 'Servizio'}</p>
                        {(item.date || item.time) && (
                          <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            📅 {item.date || '-'} {item.time ? `alle ${item.time}` : ''}
                          </p>
                        )}
                        {item.notes && <p className={`text-xs mt-1 italic ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>💬 {item.notes}</p>}
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${isDark ? 'text-amber-400' : 'text-blue-600'}`}>
                          €{(item.price || 0).toFixed(2)}
                        </p>
                        {item.priceType === 'hourly' && typeof item.hours === 'number' && (
                          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{item.hours}h</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`border-t pt-4 flex items-center justify-between ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className={`flex items-center gap-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                <User className="w-4 h-4" />
                <span className="text-sm">Totale</span>
              </div>
              <p className={`text-xl font-bold ${isDark ? 'text-amber-400' : 'text-blue-600'}`}>€{(serviceRequest.total || 0).toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
