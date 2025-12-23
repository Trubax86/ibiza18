import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  Users, 
  ArrowRight,
  Instagram,
  Facebook,
  Menu,
  X,
  Bike,
  Shield,
  Globe,
  Building2,
  Anchor,
  Car,
  Mail,
  MapPin
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';

interface WelcomePageProps {
  onContinue: () => void;
}

interface SocialLinks {
  instagram: string;
  facebook: string;
  twitter: string;
  tiktok: string;
  youtube: string;
  linkedin: string;
  website: string;
}

interface MacroCategories {
  restaurants: boolean;
  services: boolean;
  rentals: boolean;
}

const WelcomePage: React.FC<WelcomePageProps> = ({ onContinue }) => {
  const { t } = useLanguage();
  const [showInfoSlides, setShowInfoSlides] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [descSlideIndex, setDescSlideIndex] = useState(0);
  const [spotlightEnabled, setSpotlightEnabled] = useState(false);
  const [socialLinks, setSocialLinks] = useState<SocialLinks>({
    instagram: '',
    facebook: '',
    twitter: '',
    tiktok: '',
    youtube: '',
    linkedin: '',
    website: '',
  });
  const [macroCategories, setMacroCategories] = useState<MacroCategories>({
    restaurants: true,
    services: true,
    rentals: false,
  });

  // Load platform settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const app = getApp();
        const db = getFirestore(app);
        
        // Load social links
        const socialDoc = await getDoc(doc(db, 'platformSettings', 'socialLinks'));
        if (socialDoc.exists()) {
          const data = socialDoc.data();
          setSocialLinks({
            instagram: data.instagram || '',
            facebook: data.facebook || '',
            twitter: data.twitter || '',
            tiktok: data.tiktok || '',
            youtube: data.youtube || '',
            linkedin: data.linkedin || '',
            website: data.website || '',
          });
        }

        // Load macro categories
        const categoriesDoc = await getDoc(doc(db, 'platformSettings', 'macroCategories'));
        if (categoriesDoc.exists()) {
          const data = categoriesDoc.data();
          setMacroCategories({
            restaurants: data.restaurants !== false,
            services: data.services !== false,
            rentals: data.rentals !== false,
          });
        }
      } catch (error) {
        console.error('Error loading platform settings:', error);
      }
    };

    loadSettings();
  }, []);

  // Initial animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Description slides rotation (every 5 seconds)
  const descriptionSlides = [
    t.welcome.descSlide1 || 'We are a high-end company dedicated to supporting you in your day-to-day life. Our services range from food and drink delivery to storage solutions, home car washing, plumbing, electrical work, and much more.',
    t.welcome.descSlide2 || 'We provide practical solutions to everyday problems, with services that go far beyond the basics to ensure all your needs are fully met.',
    t.welcome.descSlide3 || 'Our highly skilled professionals add real value to your life by taking care of essential and time-consuming tasks, giving you back your most valuable asset: time.',
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setDescSlideIndex((prev) => (prev + 1) % descriptionSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [descriptionSlides.length]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black relative overflow-hidden">
      {/* Superlux background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-gray-400/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-400/5 rounded-full blur-3xl" />
      </div>

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header with info button */}
        <header className="p-4 flex justify-between items-center">
          <div className="w-10" /> {/* Spacer */}
          
          {/* Info Button */}
          <button 
            onClick={() => setShowInfoSlides(true)}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors border border-white/20"
          >
            <Menu className="w-5 h-5 text-white" />
          </button>
        </header>

        {/* Logo Section - Superlux style */}
        <div className={`flex-1 flex flex-col items-center justify-center px-6 transition-all duration-1000 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
          <div className="relative mb-8">
            {/* Gold glow effect */}
            <div 
              className="absolute inset-0 rounded-full blur-3xl animate-pulse scale-150" 
              style={{ 
                background: 'radial-gradient(ellipse at center, rgba(251,191,36,0.3) 0%, rgba(251,191,36,0.1) 40%, transparent 70%)',
              }} 
            />
            <img 
              src="/WELLCOME.png" 
              alt="Ibiza At Your Service" 
              className={`relative w-56 h-56 md:w-72 md:h-72 object-contain drop-shadow-2xl transition-all duration-700 ${logoLoaded ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}
              onLoad={() => setLogoLoaded(true)}
            />
          </div>

          {/* Tagline with Spotlight Effect */}
          <div className="text-center max-w-md relative">
            {/* Spotlight Effect - Ibiza Nightclub Style */}
            {spotlightEnabled && (
              <>
                {/* Main spotlight beams */}
                <div className="absolute inset-0 pointer-events-none overflow-visible">
                  {/* Left spotlight */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px]">
                    <div className="absolute inset-0 bg-gradient-radial from-amber-400/30 via-amber-500/10 to-transparent blur-3xl animate-pulse" 
                         style={{ animationDuration: '3s' }} />
                  </div>
                  {/* Right spotlight */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px]">
                    <div className="absolute inset-0 bg-gradient-radial from-purple-400/20 via-purple-500/10 to-transparent blur-3xl animate-pulse" 
                         style={{ animationDuration: '4s', animationDelay: '1s' }} />
                  </div>
                  {/* Center glow */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px]">
                    <div className="absolute inset-0 bg-gradient-radial from-white/20 via-amber-300/10 to-transparent blur-2xl animate-pulse" 
                         style={{ animationDuration: '2.5s', animationDelay: '0.5s' }} />
                  </div>
                  {/* Rotating beams */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] animate-spin" 
                       style={{ animationDuration: '20s' }}>
                    <div className="absolute top-0 left-1/2 w-1 h-full bg-gradient-to-b from-amber-400/40 via-amber-500/20 to-transparent blur-sm" />
                    <div className="absolute top-0 left-1/2 w-1 h-full bg-gradient-to-b from-purple-400/30 via-purple-500/15 to-transparent blur-sm rotate-45" />
                  </div>
                </div>
                {/* Sparkle particles */}
                <div className="absolute inset-0 pointer-events-none">
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-1 h-1 bg-white rounded-full animate-pulse"
                      style={{
                        left: `${20 + Math.random() * 60}%`,
                        top: `${20 + Math.random() * 60}%`,
                        animationDuration: `${1 + Math.random() * 2}s`,
                        animationDelay: `${Math.random() * 2}s`,
                        opacity: 0.6,
                      }}
                    />
                  ))}
                </div>
              </>
            )}
            
            <h1 className="relative text-3xl md:text-4xl font-bold text-white mb-2 tracking-tight drop-shadow-[0_0_30px_rgba(251,191,36,0.5)]">
              NO QUESTIONS, ONLY SOLUTIONS
            </h1>
            <div className="h-px w-32 mx-auto bg-gradient-to-r from-transparent via-amber-500 to-transparent mb-4" />
            
            {/* Spotlight Toggle Button */}
            <button
              onClick={() => setSpotlightEnabled(!spotlightEnabled)}
              className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-xs text-gray-500 hover:text-amber-400 transition-colors"
              title={spotlightEnabled ? 'Disabilita faretti' : 'Abilita faretti'}
            >
              {spotlightEnabled ? '✨ Faretti ON' : '💡 Faretti OFF'}
            </button>
          </div>

          {/* Description Slides */}
          <div className="mt-3 w-full max-w-4xl mx-auto px-6">
            <div className="relative h-28 md:h-16 overflow-hidden">
              {descriptionSlides.map((slide, index) => (
                <p
                  key={index}
                  className={`absolute inset-0 text-center text-gray-300 text-base md:text-lg leading-relaxed transition-all duration-700 ${
                    index === descSlideIndex 
                      ? 'opacity-100 translate-y-0' 
                      : 'opacity-0 translate-y-4'
                  }`}
                >
                  {slide}
                </p>
              ))}
            </div>
            {/* Slide indicators */}
            <div className="flex justify-center gap-2 mt-4">
              {descriptionSlides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setDescSlideIndex(index)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === descSlideIndex 
                      ? 'w-6 bg-amber-500' 
                      : 'w-1.5 bg-gray-600 hover:bg-gray-500'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom section */}
        <div className={`flex-shrink-0 px-6 pb-8 transition-all duration-700 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {/* Start Button - Superlux style */}
          <button
            onClick={onContinue}
            className="w-full max-w-md mx-auto block bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-gray-900 py-4 px-8 rounded-2xl font-bold text-lg shadow-xl hover:shadow-amber-500/25 transform hover:scale-[1.02] transition-all duration-300 flex items-center justify-center gap-3"
          >
            {t.welcome.startNow}
            <ArrowRight className="w-5 h-5" />
          </button>

          {/* Version info */}
          <p className="text-center text-gray-600 text-xs mt-4">
            v1.0.0
          </p>
        </div>
      </div>

      {/* Info Dialog - Platform Description */}
      {showInfoSlides && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowInfoSlides(false)}>
          <div className="bg-gradient-to-b from-gray-900 to-gray-800 rounded-3xl max-w-lg w-full shadow-2xl border border-amber-500/20 max-h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {/* Fixed Header */}
            <div className="flex justify-between items-center p-6 border-b border-amber-500/20 bg-gray-900 flex-shrink-0">
              <div className="flex items-center gap-3">
                <img src="/icon.png" alt="Ibiza" className="w-10 h-10" />
                <div>
                  <h3 className="text-xl font-bold text-white">{t.welcome.infoTitle}</h3>
                  <p className="text-amber-400 text-xs">{(t.welcome as any).infoPlatformSubtitle || 'La tua piattaforma di servizi'}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowInfoSlides(false)}
                className="p-2 rounded-full hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
              {/* Elegant flowing text with single-color icons */}
              <div className="prose prose-invert max-w-none">
                
                {/* Delivery Section */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-3">
                    <Bike className="w-8 h-8 text-gray-400" />
                    <h4 className="text-xl font-bold text-white m-0">{(t.welcome as any).infoDeliveryTitle || 'Consegna a Domicilio'}</h4>
                  </div>
                  <p className="text-gray-300 leading-relaxed ml-11">
                    {(t.welcome as any).infoDeliveryDesc || 'Ordina i tuoi prodotti preferiti e ricevili comodamente a casa tua. La nostra rete di rider professionisti garantisce consegne rapide e sicure in tutta l\'isola. Dai ristoranti ai negozi, tutto ciò di cui hai bisogno è a portata di click.'}
                  </p>
                </div>

                {/* Work With Us Section */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-3">
                    <Users className="w-8 h-8 text-gray-400" />
                    <h4 className="text-xl font-bold text-white m-0">{(t.welcome as any).infoWorkWithUsTitle || 'Lavora con Noi'}</h4>
                  </div>
                  <p className="text-gray-300 leading-relaxed ml-11">
                    {(t.welcome as any).infoWorkWithUsDesc || 'Entra a far parte del nostro team dinamico e in crescita. Offriamo opportunità per rider, ristoratori, professionisti e imprenditori. Lavora in autonomia, gestisci i tuoi orari e guadagna in modo flessibile. Unisciti a centinaia di partner che hanno già scelto di crescere con noi.'}
                  </p>
                </div>

                {/* Professional Services Section */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-3">
                    <Wrench className="w-8 h-8 text-gray-400" />
                    <h4 className="text-xl font-bold text-white m-0">{(t.welcome as any).infoServicesTitle || 'Servizi Professionali'}</h4>
                  </div>
                  <p className="text-gray-300 leading-relaxed ml-11">
                    {(t.welcome as any).infoServicesDesc || 'Trova professionisti qualificati per ogni tua esigenza. Idraulici, elettricisti, giardinieri, personal trainer, fotografi e molto altro. Tutti i nostri partner sono verificati e valutati dalla community. Prenota online e ricevi assistenza di qualità quando ne hai bisogno.'}
                  </p>
                </div>

                {/* Become Partner Section */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-3">
                    <Shield className="w-8 h-8 text-gray-400" />
                    <h4 className="text-xl font-bold text-white m-0">{(t.welcome as any).infoPartnerTitle || 'Diventa Partner'}</h4>
                  </div>
                  <p className="text-gray-300 leading-relaxed ml-11">
                    {(t.welcome as any).infoPartnerDesc || 'Sei un ristoratore, un professionista o un imprenditore? Espandi il tuo business con la nostra piattaforma. Registrazione semplice, zero costi iniziali, pagamenti sicuri e assistenza dedicata. Raggiungi migliaia di potenziali clienti e fai crescere la tua attività con noi.'}
                  </p>
                </div>

                {/* Accommodations Section - Always show */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-3">
                    <Building2 className="w-8 h-8 text-gray-400" />
                    <h4 className="text-xl font-bold text-white m-0">{(t.welcome as any).infoAccommodationsTitle || 'Alloggi per Turisti'}</h4>
                  </div>
                  <p className="text-gray-300 leading-relaxed ml-11">
                    {(t.welcome as any).infoAccommodationsDesc || 'Trova l\'alloggio perfetto per la tua vacanza a Ibiza. Case vacanza, appartamenti, ville e stanze in affitto. Soluzioni per ogni budget e necessità, tutte verificate e recensite. Prenota in pochi click e goditi il tuo soggiorno nell\'isola più bella del Mediterraneo.'}
                  </p>
                </div>

                {/* Boat and Car Rental - Only show if macroCategories.rentals is true */}
                {macroCategories.rentals && (
                  <>
                    <div className="mb-8">
                      <div className="flex items-center gap-3 mb-3">
                        <Anchor className="w-8 h-8 text-gray-400" />
                        <h4 className="text-xl font-bold text-white m-0">{(t.welcome as any).infoBoatRentalTitle || 'Noleggio Barche'}</h4>
                      </div>
                      <p className="text-gray-300 leading-relaxed ml-11">
                        {(t.welcome as any).infoBoatRentalDesc || 'Esplora le acque cristalline di Ibiza con le nostre barche a noleggio. Gommoni, yacht, catamarani e barche a vela. Con o senza skipper, per mezza giornata o settimane intere. Scopri calette nascoste, fai snorkeling e vivi un\'esperienza indimenticabile sul mare.'}
                      </p>
                    </div>

                    <div className="mb-8">
                      <div className="flex items-center gap-3 mb-3">
                        <Car className="w-8 h-8 text-gray-400" />
                        <h4 className="text-xl font-bold text-white m-0">{(t.welcome as any).infoCarRentalTitle || 'Noleggio Auto'}</h4>
                      </div>
                      <p className="text-gray-300 leading-relaxed ml-11">
                        {(t.welcome as any).infoCarRentalDesc || 'Muoviti liberamente sull\'isola con il nostro servizio di noleggio auto. Auto economiche, SUV, cabrio e veicoli di lusso. Ritiro e consegna flessibili, assicurazione inclusa. Esplora ogni angolo di Ibiza in totale autonomia e comfort.'}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Social Links Section - Unified white icons without colored containers */}
              {Object.values(socialLinks).some(link => link && link.trim() !== '') && (
                <div className="pt-4 border-t border-white/10">
                  <h4 className="text-lg font-bold text-white mb-3">{t.welcome.infoFollowUs || 'Seguici'}</h4>
                  <div className="flex flex-wrap gap-3">
                    {socialLinks.instagram && (
                      <a href={socialLinks.instagram} target="_blank" rel="noopener noreferrer"
                        className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all">
                        <Instagram className="w-5 h-5 text-white" />
                      </a>
                    )}
                    {socialLinks.facebook && (
                      <a href={socialLinks.facebook} target="_blank" rel="noopener noreferrer"
                        className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all">
                        <Facebook className="w-5 h-5 text-white" />
                      </a>
                    )}
                    {socialLinks.tiktok && (
                      <a href={socialLinks.tiktok} target="_blank" rel="noopener noreferrer"
                        className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all">
                        <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                        </svg>
                      </a>
                    )}
                    {socialLinks.youtube && (
                      <a href={socialLinks.youtube} target="_blank" rel="noopener noreferrer"
                        className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all">
                        <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                        </svg>
                      </a>
                    )}
                    {socialLinks.website && (
                      <a href={socialLinks.website} target="_blank" rel="noopener noreferrer"
                        className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all">
                        <Globe className="w-5 h-5 text-white" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Contact info */}
              <div className="pt-4 border-t border-white/10">
                <h4 className="text-sm font-semibold text-gray-400 mb-3">{t.welcome.infoContacts || 'Contatti'}</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Mail className="w-4 h-4" />
                    <span className="text-sm">info@ibizaatyourservice.com</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-400">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm">Ibiza, Isole Baleari, Spagna</span>
                  </div>
                </div>
              </div>

              {/* Fixed Social Links */}
              <div className="pt-6 border-t border-white/10 mt-4">
                <h4 className="text-sm font-semibold text-gray-400 mb-3">{t.welcome.infoFollowUs || 'Seguici'}</h4>
                <div className="flex gap-3 justify-center">
                  <a 
                    href="https://instagram.com/ibizaatyourservice" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all"
                  >
                    <Instagram className="w-5 h-5 text-white" />
                  </a>
                  <a 
                    href="https://tiktok.com/@ibizaatyourservice" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all"
                  >
                    <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                    </svg>
                  </a>
                  <a 
                    href="https://facebook.com/ibizaatyourservice" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all"
                  >
                    <Facebook className="w-5 h-5 text-white" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slideInRight {
          animation: slideInRight 0.3s ease-out forwards;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #4b5563;
          border-radius: 3px;
          transition: background 0.2s;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #6b7280;
        }
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #4b5563 transparent;
        }
      `}</style>
    </div>
  );
};

export default WelcomePage;
