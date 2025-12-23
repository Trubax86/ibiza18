import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, User, Save, ChevronDown, Key, CheckCircle, XCircle, Wrench, MapPin, DollarSign } from 'lucide-react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, updateDoc, getDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { getFirebaseApp } from '../config/firebase';
import { isValidInviteCode, getRoleFromCode } from '../services/emailService';
import { useLanguage } from '../i18n/LanguageContext';
import AddressAutocomplete from '../components/AddressAutocomplete';

interface Zone {
  id: string;
  name: string;
  city: string;
}

const PHONE_PREFIXES = [
  { code: '+39', country: '🇮🇹 Italia', flag: '🇮🇹' },
  { code: '+1', country: '🇺🇸 Stati Uniti', flag: '🇺🇸' },
  { code: '+44', country: '🇬🇧 Regno Unito', flag: '🇬🇧' },
  { code: '+33', country: '🇫🇷 Francia', flag: '🇫🇷' },
  { code: '+49', country: '🇩🇪 Germania', flag: '🇩🇪' },
  { code: '+34', country: '🇪🇸 Spagna', flag: '🇪🇸' },
];

// Categorie di servizi raggruppate
const SERVICE_CATEGORIES = [
  { id: 'maintenance', name: '🏠 Manutenzione Casa', color: 'bg-amber-50' },
  { id: 'personal', name: '👤 Servizi alla Persona', color: 'bg-pink-50' },
  { id: 'events', name: '🎉 Eventi & Intrattenimento', color: 'bg-purple-50' },
  { id: 'equipment', name: '🔊 Noleggio Attrezzature', color: 'bg-cyan-50' },
  { id: 'assistance', name: '🤝 Assistenza', color: 'bg-teal-50' },
  { id: 'rentals', name: '🏡 Affitti & Alloggi', color: 'bg-emerald-50' },
  { id: 'nautical', name: '⛵ Nautica', color: 'bg-blue-50' },
  { id: 'vehicles', name: '🚗 Veicoli', color: 'bg-slate-50' },
  { id: 'emergency', name: '🚨 Emergenze', color: 'bg-red-50' },
];

const SERVICE_TYPES = [
  // Manutenzione Casa
  { id: 'plumber', name: 'Idraulico', icon: '🚿', category: 'maintenance' },
  { id: 'electrician', name: 'Elettricista', icon: '⚡', category: 'maintenance' },
  { id: 'mason', name: 'Muratore', icon: '🧱', category: 'maintenance' },
  { id: 'carpenter', name: 'Falegname', icon: '🪵', category: 'maintenance' },
  { id: 'painter', name: 'Imbianchino', icon: '🎨', category: 'maintenance' },
  { id: 'mechanic', name: 'Meccanico', icon: '🔩', category: 'maintenance' },
  { id: 'gardener', name: 'Giardiniere', icon: '🌳', category: 'maintenance' },
  { id: 'cleaner', name: 'Pulizie', icon: '🧹', category: 'maintenance' },
  { id: 'locksmith', name: 'Fabbro', icon: '🔑', category: 'maintenance' },
  { id: 'ac_technician', name: 'Tecnico Clima', icon: '❄️', category: 'maintenance' },
  { id: 'pest_control', name: 'Disinfestazione', icon: '🐜', category: 'maintenance' },
  
  // Servizi alla Persona
  { id: 'chef', name: 'Chef Privato', icon: '👨‍🍳', category: 'personal' },
  { id: 'personal_trainer', name: 'Personal Trainer', icon: '💪', category: 'personal' },
  { id: 'beautician', name: 'Estetista', icon: '💅', category: 'personal' },
  { id: 'hairdresser', name: 'Parrucchiere', icon: '💇', category: 'personal' },
  { id: 'masseur', name: 'Massaggiatore', icon: '💆', category: 'personal' },
  { id: 'nutritionist', name: 'Nutrizionista', icon: '🥗', category: 'personal' },
  { id: 'tutor', name: 'Tutor/Insegnante', icon: '📚', category: 'personal' },
  
  // Eventi & Intrattenimento
  { id: 'dj', name: 'DJ', icon: '🎧', category: 'events' },
  { id: 'musician', name: 'Musicista', icon: '🎸', category: 'events' },
  { id: 'band', name: 'Band/Gruppo', icon: '🎤', category: 'events' },
  { id: 'dancer', name: 'Ballerino/a', icon: '💃', category: 'events' },
  { id: 'photographer', name: 'Fotografo', icon: '📸', category: 'events' },
  { id: 'videomaker', name: 'Videomaker', icon: '🎬', category: 'events' },
  { id: 'animator', name: 'Animatore', icon: '🎪', category: 'events' },
  { id: 'magician', name: 'Mago', icon: '🎩', category: 'events' },
  { id: 'catering', name: 'Catering', icon: '🍽️', category: 'events' },
  { id: 'event_planner', name: 'Wedding/Event Planner', icon: '💒', category: 'events' },
  
  // Noleggio Attrezzature
  { id: 'audio_equipment', name: 'Audio Equipment', icon: '🔊', category: 'equipment' },
  { id: 'lighting', name: 'Luci & Effetti', icon: '💡', category: 'equipment' },
  { id: 'stage', name: 'Palchi & Strutture', icon: '🎪', category: 'equipment' },
  { id: 'projector', name: 'Proiettori & Schermi', icon: '📽️', category: 'equipment' },
  { id: 'party_equipment', name: 'Attrezzature Feste', icon: '🎈', category: 'equipment' },
  { id: 'tools', name: 'Attrezzi Lavoro', icon: '🔧', category: 'equipment' },
  
  // Assistenza
  { id: 'babysitter', name: 'Babysitter', icon: '👶', category: 'assistance' },
  { id: 'caregiver', name: 'Badante', icon: '🧓', category: 'assistance' },
  { id: 'dogsitter', name: 'Dog Sitter', icon: '🐕', category: 'assistance' },
  { id: 'catsitter', name: 'Cat Sitter', icon: '🐱', category: 'assistance' },
  { id: 'nurse', name: 'Infermiere a Domicilio', icon: '👩‍⚕️', category: 'assistance' },
  { id: 'physiotherapist', name: 'Fisioterapista', icon: '🏥', category: 'assistance' },
  
  // Affitti & Alloggi
  { id: 'apartment', name: 'Appartamento', icon: '🏢', category: 'rentals' },
  { id: 'villa', name: 'Villa', icon: '🏡', category: 'rentals' },
  { id: 'room', name: 'Stanza', icon: '🛏️', category: 'rentals' },
  { id: 'bnb', name: 'B&B', icon: '🏨', category: 'rentals' },
  { id: 'vacation_home', name: 'Casa Vacanze', icon: '🌴', category: 'rentals' },
  { id: 'chalet', name: 'Chalet', icon: '🏔️', category: 'rentals' },
  { id: 'trullo', name: 'Trullo/Masseria', icon: '🏛️', category: 'rentals' },
  { id: 'glamping', name: 'Glamping', icon: '⛺', category: 'rentals' },
  
  // Nautica
  { id: 'boat', name: 'Barca a Vela', icon: '⛵', category: 'nautical' },
  { id: 'yacht', name: 'Yacht', icon: '🛥️', category: 'nautical' },
  { id: 'dinghy', name: 'Gommone', icon: '🚤', category: 'nautical' },
  { id: 'jet_ski', name: 'Moto d\'Acqua', icon: '🌊', category: 'nautical' },
  { id: 'canoe', name: 'Canoa/Kayak', icon: '🛶', category: 'nautical' },
  { id: 'skipper', name: 'Skipper', icon: '🧑‍✈️', category: 'nautical' },
  
  // Veicoli
  { id: 'car', name: 'Auto', icon: '🚗', category: 'vehicles' },
  { id: 'motorcycle', name: 'Moto', icon: '🏍️', category: 'vehicles' },
  { id: 'scooter', name: 'Scooter', icon: '🛵', category: 'vehicles' },
  { id: 'ebike', name: 'E-Bike', icon: '🚲', category: 'vehicles' },
  { id: 'camper', name: 'Camper', icon: '🚐', category: 'vehicles' },
  { id: 'van', name: 'Furgone', icon: '🚚', category: 'vehicles' },
  
  // Emergenze
  { id: 'roadside', name: 'Soccorso Stradale', icon: '🚨', category: 'emergency' },
  { id: 'tow_truck', name: 'Carro Attrezzi', icon: '🚛', category: 'emergency' },
  { id: 'emergency_plumber', name: 'Idraulico Urgente', icon: '🚿', category: 'emergency' },
  { id: 'emergency_electrician', name: 'Elettricista Urgente', icon: '⚡', category: 'emergency' },
  { id: 'emergency_locksmith', name: 'Fabbro Urgente', icon: '🔐', category: 'emergency' },
  
  // Altro
  { id: 'other', name: 'Altro', icon: '⚙️', category: 'other' },
];

export default function ServiceProviderSetup() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [selectedServiceCategory, setSelectedServiceCategory] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [showPrefixDropdown, setShowPrefixDropdown] = useState(false);
  const [showZoneDropdown, setShowZoneDropdown] = useState(false);
  const [availableZones, setAvailableZones] = useState<Zone[]>([]);
  const [showManualAddress, setShowManualAddress] = useState(false);
  
  const [currentStep, setCurrentStep] = useState(1);
  const [inviteCode, setInviteCode] = useState('');
  const [codeVerified, setCodeVerified] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [serviceName, setServiceName] = useState('');
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phonePrefix: '+39',
    phoneNumber: '',
    serviceName: '',
    serviceType: '',
    customServiceType: '',
    serviceDescription: '',
    street: '',
    streetNumber: '',
    city: '',
    postalCode: '',
    hourlyRate: '',
    isOccasional: false,
    acceptsCash: true,
    zoneId: '',
    zoneName: '',
    customCity: '',
    customProvince: '',
    customCap: '',
    coverageArea: '',
  });

  useEffect(() => {
    checkExistingInvite();
    loadZones();
  }, []);

  const loadZones = async () => {
    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const zonesSnapshot = await getDocs(collection(db, 'zones'));
      const zonesData: Zone[] = [];
      zonesSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.isActive !== false) {
          zonesData.push({
            id: docSnap.id,
            name: data.name || docSnap.id,
            city: data.city || '',
          });
        }
      });
      setAvailableZones(zonesData);
    } catch (error) {
      console.error('Error loading zones:', error);
    }
  };

  // Funzione per precompilare il form con i dati esistenti
  const prefillFormData = (data: any) => {
    setFormData(prev => ({
      ...prev,
      // Dati personali
      firstName: data.firstName || data.fullName?.split(' ')[0] || prev.firstName,
      lastName: data.lastName || data.fullName?.split(' ').slice(1).join(' ') || prev.lastName,
      phoneNumber: data.phone?.replace(/^\+\d+/, '') || data.phoneNumber || prev.phoneNumber,
      // Dati servizio
      serviceName: data.serviceName || data.businessName || prev.serviceName,
      serviceType: data.serviceType || prev.serviceType,
      customServiceType: data.customServiceType || prev.customServiceType,
      serviceDescription: data.serviceDescription || prev.serviceDescription,
      // Indirizzo
      street: data.address?.street || data.businessAddress?.split(',')[0]?.trim() || prev.street,
      city: data.address?.city || prev.city,
      postalCode: data.address?.postalCode || prev.postalCode,
      // Tariffa e opzioni
      hourlyRate: data.hourlyRate?.toString() || prev.hourlyRate,
      isOccasional: data.isOccasional ?? prev.isOccasional,
      acceptsCash: data.acceptsCash ?? prev.acceptsCash,
      // Zona
      zoneId: data.zoneId || data.existingZoneId || prev.zoneId,
      zoneName: data.zoneName || data.desiredZone || prev.zoneName,
    }));
    
    if (data.serviceName || data.businessName) {
      setServiceName(data.serviceName || data.businessName);
    }
  };

  const checkExistingInvite = async () => {
    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const auth = getAuth(app);
      
      if (!auth.currentUser) {
        navigate('/auth');
        return;
      }

      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.inviteCode) {
          setInviteCode(userData.inviteCode);
          setCodeVerified(true);
          setCurrentStep(2);
          
          // Precompila con i dati dell'utente
          prefillFormData(userData);
          
          // Cerca anche nella workRequest per dati aggiuntivi
          try {
            const workRequestQuery = query(
              collection(db, 'workRequests'),
              where('userEmail', '==', auth.currentUser.email?.toLowerCase())
            );
            const workRequestSnapshot = await getDocs(workRequestQuery);
            if (!workRequestSnapshot.empty) {
              const requestData = workRequestSnapshot.docs[0].data();
              prefillFormData(requestData);
            }
          } catch (e) {
            console.log('Could not load work request data');
          }
        }
      }
    } catch (error) {
      console.error('Error checking invite:', error);
    }
  };

  const verifyCode = async () => {
    if (!inviteCode.trim()) {
      setCodeError('Inserisci il codice invito');
      return;
    }

    setVerifyingCode(true);
    setCodeError('');

    try {
      if (!isValidInviteCode(inviteCode)) {
        setCodeError('Formato codice non valido');
        setVerifyingCode(false);
        return;
      }

      const role = getRoleFromCode(inviteCode);
      if (role !== 'service_provider') {
        setCodeError('Questo codice non è valido per i fornitori di servizi');
        setVerifyingCode(false);
        return;
      }

      const app = getFirebaseApp();
      const db = getFirestore(app);
      const auth = getAuth(app);

      if (!auth.currentUser) {
        setCodeError('Utente non autenticato');
        setVerifyingCode(false);
        return;
      }

      // Prima prova a cercare in pendingUsers con l'email dell'utente corrente
      const pendingDoc = await getDoc(doc(db, 'pendingUsers', auth.currentUser.email?.toLowerCase() || ''));
      
      if (pendingDoc.exists()) {
        const pendingData = pendingDoc.data();
        if (pendingData.inviteCode === inviteCode) {
          setCodeVerified(true);
          setCurrentStep(2);
          
          // Precompila con i dati del pending user
          prefillFormData(pendingData);
          
          // Cerca anche nella workRequest per dati aggiuntivi
          try {
            const workRequestQuery = query(
              collection(db, 'workRequests'),
              where('userEmail', '==', auth.currentUser.email?.toLowerCase())
            );
            const workRequestSnapshot = await getDocs(workRequestQuery);
            if (!workRequestSnapshot.empty) {
              const requestData = workRequestSnapshot.docs[0].data();
              prefillFormData(requestData);
            }
          } catch (e) {
            console.log('Could not load work request data');
          }
          setVerifyingCode(false);
          return;
        }
      }
      
      // Cerca in users/{uid} per codice già assegnato
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (userDoc.exists() && userDoc.data().inviteCode === inviteCode) {
        setCodeVerified(true);
        setCurrentStep(2);
        const userData = userDoc.data();
        
        // Precompila con i dati dell'utente
        prefillFormData(userData);
        
        // Cerca anche nella workRequest per dati aggiuntivi
        try {
          const workRequestQuery = query(
            collection(db, 'workRequests'),
            where('userEmail', '==', auth.currentUser.email?.toLowerCase())
          );
          const workRequestSnapshot = await getDocs(workRequestQuery);
          if (!workRequestSnapshot.empty) {
            const requestData = workRequestSnapshot.docs[0].data();
            prefillFormData(requestData);
          }
        } catch (e) {
          console.log('Could not load work request data');
        }
        setVerifyingCode(false);
        return;
      }
      
      // Cerca il codice in TUTTI i pendingUsers (caso: email diversa da quella usata per registrarsi)
      const pendingUsersQuery = query(
        collection(db, 'pendingUsers'),
        where('inviteCode', '==', inviteCode),
        where('role', '==', 'service_provider')
      );
      const pendingUsersSnapshot = await getDocs(pendingUsersQuery);
      
      if (!pendingUsersSnapshot.empty) {
        const pendingData = pendingUsersSnapshot.docs[0].data();
        setCodeVerified(true);
        setCurrentStep(2);
        
        // Precompila con i dati del pending user
        prefillFormData(pendingData);
        
        // Aggiorna l'utente corrente con il codice invito e il ruolo
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          inviteCode: inviteCode,
          role: 'service_provider',
          serviceName: pendingData.serviceName || '',
          invitedBy: pendingData.invitedBy,
          invitedByName: pendingData.invitedByName,
          isSetupComplete: false,
          updatedAt: new Date(),
        });
        
        // Elimina il pending user originale
        try {
          await deleteDoc(pendingUsersSnapshot.docs[0].ref);
        } catch (e) {
          console.log('Could not delete pending user');
        }
        
        setVerifyingCode(false);
        return;
      }
      
      // Codice non trovato
      setCodeError('Codice non trovato o non valido')
    } catch (error) {
      console.error('Error verifying code:', error);
      setCodeError('Errore durante la verifica');
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const auth = getAuth(app);

      if (!auth.currentUser) {
        alert('Utente non autenticato');
        setLoading(false);
        return;
      }

      const fullPhone = `${formData.phonePrefix}${formData.phoneNumber}`;
      const fullAddress = `${formData.street} ${formData.streetNumber}, ${formData.postalCode} ${formData.city}`;

      const serviceData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: fullPhone,
        phoneNumber: fullPhone,
        serviceName: formData.serviceName || serviceName,
        serviceType: formData.serviceType,
        customServiceType: formData.customServiceType,
        serviceDescription: formData.serviceDescription,
        businessAddress: fullAddress,
        address: {
          street: formData.street,
          streetNumber: formData.streetNumber,
          city: formData.city,
          postalCode: formData.postalCode,
        },
        hourlyRate: formData.hourlyRate ? parseFloat(formData.hourlyRate) : null,
        isOccasional: formData.isOccasional,
        acceptsCash: formData.acceptsCash,
        zoneId: formData.zoneId,
        zoneName: formData.zoneName,
        isSetupComplete: true,
        isActive: true,
        updatedAt: new Date(),
        activatedAt: new Date(),
      };

      // Aggiorna il documento users
      await updateDoc(doc(db, 'users', auth.currentUser.uid), serviceData);

      // Crea anche il documento nella collection pubblica serviceProviders
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'serviceProviders', auth.currentUser.uid), {
        ...serviceData,
        email: auth.currentUser.email?.toLowerCase() || '',
        isApproved: true,
        isConfigured: false, // Non configurato finché non aggiunge servizi reali
        rating: 0,
        totalJobs: 0,
        totalEarnings: 0,
        createdAt: new Date(),
      });
      console.log('✅ Documento serviceProviders creato');

      try {
        await deleteDoc(doc(db, 'pendingUsers', auth.currentUser.email?.toLowerCase() || ''));
      } catch (e) {
        // Ignore
      }

      navigate('/service-provider');
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Errore durante il salvataggio');
    } finally {
      setLoading(false);
    }
  };

  const handleAddressSelect = (address: any) => {
    setFormData(prev => ({
      ...prev,
      street: address.street || '',
      streetNumber: address.streetNumber || '',
      city: address.city || '',
      postalCode: address.postalCode || '',
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black py-8 px-4">
      {/* Superlux background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-gray-400/10 rounded-full blur-3xl" />
      </div>
      
      <div className="relative max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <Wrench className="w-10 h-10 text-gray-900" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 to-amber-500 bg-clip-text text-transparent">{t.serviceProviderDashboard?.confirmProfile || 'Conferma Profilo Servizio'}</h1>
          <p className="text-gray-400 mt-2">{t.serviceProviderDashboard?.verifyAndConfirm || 'Verifica e conferma i tuoi dati per attivare il profilo'}</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <div className={`flex items-center gap-2 ${currentStep >= 1 ? 'text-white' : 'text-gray-500'}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${currentStep >= 1 ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-gray-900 shadow-lg' : 'bg-gray-700'}`}>
              1
            </div>
            <span className="font-medium">{t.serviceProviderDashboard?.verification || 'Verifica'}</span>
          </div>
          <div className={`w-12 h-1 rounded transition-all ${currentStep >= 2 ? 'bg-gradient-to-r from-amber-500 to-amber-600' : 'bg-gray-700'}`} />
          <div className={`flex items-center gap-2 ${currentStep >= 2 ? 'text-white' : 'text-gray-500'}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${currentStep >= 2 ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-gray-900 shadow-lg' : 'bg-gray-700'}`}>
              2
            </div>
            <span className="font-medium">{t.serviceProviderDashboard?.confirmation || 'Conferma'}</span>
          </div>
        </div>

        {/* Step 1: Code Verification */}
        {currentStep === 1 && (
          <div className="bg-gradient-to-b from-gray-800/90 to-gray-900/90 backdrop-blur-sm rounded-3xl shadow-2xl p-8 border border-amber-500/20">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Key className="w-8 h-8 text-gray-900" />
              </div>
              <h2 className="text-xl font-bold text-white">{t.serviceProviderDashboard?.enterInviteCode || 'Inserisci il Codice Invito'}</h2>
              <p className="text-gray-400 mt-2">{t.serviceProviderDashboard?.codeReceivedByEmail || 'Hai ricevuto un codice via email'}</p>
            </div>

            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="SP-XXXXXX"
                  className="w-full px-4 py-3 text-center text-2xl font-mono tracking-widest border-2 border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-500 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
                {codeError && (
                  <div className="flex items-center gap-2 text-red-600 mt-2">
                    <XCircle className="w-4 h-4" />
                    <span className="text-sm">{codeError}</span>
                  </div>
                )}
                {codeVerified && (
                  <div className="flex items-center gap-2 text-green-600 mt-2">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm">Codice verificato!</span>
                  </div>
                )}
              </div>

              <button
                onClick={verifyCode}
                disabled={verifyingCode || !inviteCode.trim()}
                className="w-full bg-gradient-to-r from-amber-500 to-amber-600 text-gray-900 py-3 rounded-xl font-semibold hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all"
              >
                {verifyingCode ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Verifica in corso...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Verifica Codice
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Profile Form */}
        {currentStep === 2 && (
          <form onSubmit={handleSubmit} className="bg-gradient-to-b from-gray-800/90 to-gray-900/90 backdrop-blur-sm rounded-3xl shadow-2xl p-8 space-y-6 border border-amber-500/20">
            {/* Service Name */}
            {serviceName && (
              <div className="bg-gradient-to-r from-amber-900/30 to-amber-800/20 border border-amber-500/30 rounded-xl p-4 mb-6">
                <p className="text-sm text-amber-400 font-medium">{t.serviceProviderDashboard?.servicesTab || 'Servizio'}</p>
                <p className="text-lg font-bold text-white">{serviceName}</p>
              </div>
            )}

            {/* Personal Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Nome</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="Mario"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Cognome</label>
                <input
                  type="text"
                  required
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="Rossi"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Telefono</label>
              <div className="flex gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowPrefixDropdown(!showPrefixDropdown)}
                    className="flex items-center gap-2 px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 hover:bg-gray-600/50 text-white"
                  >
                    <span>{PHONE_PREFIXES.find(p => p.code === formData.phonePrefix)?.flag}</span>
                    <span>{formData.phonePrefix}</span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {showPrefixDropdown && (
                    <div className="absolute top-full left-0 mt-1 bg-gray-800 border border-gray-600 rounded-xl shadow-lg z-10 w-48 max-h-60 overflow-y-auto">
                      {PHONE_PREFIXES.map((prefix) => (
                        <button
                          key={prefix.code}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, phonePrefix: prefix.code });
                            setShowPrefixDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-700 flex items-center gap-2 text-white"
                        >
                          <span>{prefix.flag}</span>
                          <span>{prefix.code}</span>
                          <span className="text-gray-400 text-sm">{prefix.country}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative flex-1">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    type="tel"
                    required
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="123 456 7890"
                  />
                </div>
              </div>
            </div>

            {/* Service Type */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tipo di Servizio *</label>
              
              {/* Category Filter */}
              <div className="flex flex-wrap gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setSelectedServiceCategory('all')}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    selectedServiceCategory === 'all'
                      ? 'bg-amber-500 text-gray-900'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  📋 Tutti
                </button>
                {SERVICE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedServiceCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      selectedServiceCategory === cat.id
                        ? 'bg-amber-500 text-gray-900'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
              
              {/* Service Grid */}
              <label className="block text-sm font-medium text-gray-300 mb-2">Seleziona il tipo di servizio *</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto p-1">
                {SERVICE_TYPES
                  .filter(s => selectedServiceCategory === 'all' || s.category === selectedServiceCategory)
                  .map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, serviceType: service.id })}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      formData.serviceType === service.id
                        ? 'border-amber-500 bg-amber-500/20 shadow-md'
                        : 'border-gray-600 bg-gray-700/50 hover:border-amber-400 hover:shadow-sm'
                    }`}
                  >
                    <div className="text-2xl mb-1">{service.icon}</div>
                    <div className={`text-xs font-medium leading-tight ${formData.serviceType === service.id ? 'text-amber-400' : 'text-gray-300'}`}>{service.name}</div>
                  </button>
                ))}
              </div>
              
              {formData.serviceType === 'other' && (
                <input
                  type="text"
                  value={formData.customServiceType}
                  onChange={(e) => setFormData({ ...formData, customServiceType: e.target.value })}
                  className="w-full mt-2 px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="Specifica il tipo di servizio"
                />
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Descrizione Servizio</label>
              <textarea
                value={formData.serviceDescription}
                onChange={(e) => setFormData({ ...formData, serviceDescription: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                placeholder="Descrivi i servizi che offri..."
              />
            </div>

            {/* Hourly Rate */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Tariffa Oraria (€)</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="number"
                  step="0.01"
                  value={formData.hourlyRate}
                  onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="25.00"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Indirizzo</label>
              {!showManualAddress ? (
                <AddressAutocomplete
                  onAddressSelect={handleAddressSelect}
                  placeholder="Cerca il tuo indirizzo..."
                />
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={formData.street}
                    onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                    className="col-span-2 px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="Via"
                  />
                  <input
                    type="text"
                    value={formData.streetNumber}
                    onChange={(e) => setFormData({ ...formData, streetNumber: e.target.value })}
                    className="px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="Numero"
                  />
                  <input
                    type="text"
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    className="px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="CAP"
                  />
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="col-span-2 px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-400 focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder="Città"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowManualAddress(!showManualAddress)}
                className="text-sm text-amber-400 hover:underline mt-2"
              >
                {showManualAddress ? 'Usa ricerca automatica' : 'Inserisci manualmente'}
              </button>
            </div>

            {/* Zone Selection */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">Zona Operativa</label>
              
              {/* Zona Predefinita */}
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-2">Zona Predefinita</h4>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowZoneDropdown(!showZoneDropdown)}
                    className="w-full flex items-center justify-between px-4 py-3 border border-gray-600 rounded-xl bg-gray-700/50 hover:bg-gray-600/50 text-white"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-gray-500" />
                      <span>{formData.zoneName || 'Seleziona zona'}</span>
                    </div>
                    <ChevronDown className="w-5 h-5 text-gray-500" />
                  </button>
                  {showZoneDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-xl shadow-lg z-10 max-h-48 overflow-y-auto">
                      {availableZones.map((zone) => (
                        <button
                          key={zone.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, zoneId: zone.id, zoneName: zone.name });
                            setShowZoneDropdown(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-gray-700 flex items-center gap-2 text-white"
                        >
                          <MapPin className="w-4 h-4 text-gray-500" />
                          <span>{zone.name}</span>
                          {zone.city && <span className="text-gray-400 text-sm">({zone.city})</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Area di Copertura Personalizzata */}
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-2">Area di Copertura Personalizzata</h4>
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-400 mb-1">Città</label>
                      <input
                        type="text"
                        value={formData.customCity || ''}
                        onChange={(e) => setFormData({ ...formData, customCity: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-500"
                        placeholder="Es: Itri"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">CAP</label>
                      <input
                        type="text"
                        value={formData.customCap || ''}
                        onChange={(e) => setFormData({ ...formData, customCap: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-500"
                        placeholder="04020"
                        maxLength={5}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Provincia</label>
                    <input
                      type="text"
                      value={formData.customProvince || ''}
                      onChange={(e) => setFormData({ ...formData, customProvince: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-500"
                      placeholder="Es: Latina, Roma, Milano..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Area di Copertura</label>
                    <textarea
                      value={formData.coverageArea || ''}
                      onChange={(e) => setFormData({ ...formData, coverageArea: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-600 rounded-xl bg-gray-700/50 text-white placeholder-gray-500"
                      placeholder="Es: Centro, Frazioni limitrofe..."
                      rows={2}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isOccasional}
                  onChange={(e) => setFormData({ ...formData, isOccasional: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-amber-500 focus:ring-amber-500"
                />
                <span className="text-gray-300">Lavoro occasionale (non professionale)</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.acceptsCash}
                  onChange={(e) => setFormData({ ...formData, acceptsCash: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-amber-500 focus:ring-amber-500"
                />
                <span className="text-gray-300">Accetto pagamenti in contanti</span>
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-amber-500 to-amber-600 text-gray-900 py-4 rounded-xl font-semibold hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Salvataggio...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  {t.serviceProviderDashboard?.confirmAndActivate || 'Conferma e Attiva Profilo'}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
