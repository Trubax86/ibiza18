import { useState, useEffect, useRef, type CSSProperties } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Bike,
  Users,
  Clock,
  DollarSign,
  Headphones,
  TrendingUp,
  Package,
  Calendar,
  Info,
  MessageCircle,
  Store,
  Pencil,
  Plus,
  Trash2,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import type { LandingPageContent, LandingPageState } from '../services/landingPagesService';
import { subscribeLandingPageContent } from '../services/landingPagesService';
import ImageUpload from '../components/ImageUpload';
import '../landing-new.css';

type Language = 'en' | 'it' | 'es';

type FeatureItem = {
  id: string;
  title: string;
  desc: string;
};

type ShowcaseItem = {
  id: string;
  badge: string;
  title: string;
  desc: string;
};

type HowItWorksStep = {
  id: string;
  title: string;
  desc: string;
};

type JobItem = {
  id: string;
  title: string;
  desc: string;
};

const LEGACY_FEATURE_IDS: string[] = ['kids', 'delivery', 'eventProducts', 'storage', 'diy', 'workWithUs'];
const LEGACY_SHOWCASE_IDS: string[] = ['kidsParty', 'djSetup', 'vipTour'];
const LEGACY_JOB_IDS: string[] = ['zoneManager', 'rider', 'partner'];
const LEGACY_STEP_IDS: string[] = ['step1', 'step2', 'step3'];
const LEGACY_STAT_IDS: string[] = ['events', 'clients', 'years'];

type AboutStatItem = { id: string; number: string; label: string };

const MAINTENANCE_COPY: Record<Language, { title: string; subtitle: string }> = {
  en: {
    title: 'We will be back soon',
    subtitle: 'This site is currently under maintenance. Please check back shortly.',
  },
  it: {
    title: 'Torneremo presto',
    subtitle: 'Il sito è momentaneamente in manutenzione. Riprova tra poco.',
  },
  es: {
    title: 'Volveremos pronto',
    subtitle: 'El sitio está en mantenimiento. Vuelve pronto.',
  },
};

type LandingThemePalette = {
  primaryColor: string;
  secondaryColor: string;
  accentGold: string;
  textDark: string;
  textLight: string;
  bgLight: string;
  bgCream: string;
  white: string;
};

const THEME_PALETTES: Record<string, LandingThemePalette> = {
  default: {
    primaryColor: '#2C3E50',
    secondaryColor: '#BFA888',
    accentGold: '#D4AF37',
    textDark: '#1a1a1a',
    textLight: '#6b7280',
    bgLight: '#f8f9fa',
    bgCream: '#faf8f5',
    white: '#ffffff',
  },
  ocean: {
    primaryColor: '#0B3C5D',
    secondaryColor: '#328CC1',
    accentGold: '#D9B310',
    textDark: '#0b1f2a',
    textLight: '#4b5563',
    bgLight: '#f3f8fb',
    bgCream: '#eef6f9',
    white: '#ffffff',
  },
  sunset: {
    primaryColor: '#2D132C',
    secondaryColor: '#801336',
    accentGold: '#EE4540',
    textDark: '#1f1b24',
    textLight: '#6b7280',
    bgLight: '#fbf6f6',
    bgCream: '#faf2f2',
    white: '#ffffff',
  },
  forest: {
    primaryColor: '#1B4332',
    secondaryColor: '#2D6A4F',
    accentGold: '#52B788',
    textDark: '#102a1f',
    textLight: '#4b5563',
    bgLight: '#f4fbf7',
    bgCream: '#eff9f3',
    white: '#ffffff',
  },
};

const THEME_FONTS: Record<string, string> = {
  inter: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif",
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif",
  poppins: "'Poppins', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  montserrat: "'Montserrat', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  playfair: "'Playfair Display', Georgia, 'Times New Roman', serif",
  serif: "Georgia, 'Times New Roman', serif",
};

const AVAILABLE_FONTS: { key: string; label: string; value: string }[] = [
  { key: 'inter', label: 'Inter', value: "'Inter', sans-serif" },
  { key: 'poppins', label: 'Poppins', value: "'Poppins', sans-serif" },
  { key: 'montserrat', label: 'Montserrat', value: "'Montserrat', sans-serif" },
  { key: 'roboto', label: 'Roboto', value: "'Roboto', sans-serif" },
  { key: 'opensans', label: 'Open Sans', value: "'Open Sans', sans-serif" },
  { key: 'lato', label: 'Lato', value: "'Lato', sans-serif" },
  { key: 'raleway', label: 'Raleway', value: "'Raleway', sans-serif" },
  { key: 'nunito', label: 'Nunito', value: "'Nunito', sans-serif" },
  { key: 'quicksand', label: 'Quicksand', value: "'Quicksand', sans-serif" },
  { key: 'comfortaa', label: 'Comfortaa', value: "'Comfortaa', sans-serif" },
  { key: 'oswald', label: 'Oswald', value: "'Oswald', sans-serif" },
  { key: 'bebas', label: 'Bebas Neue', value: "'Bebas Neue', sans-serif" },
  { key: 'anton', label: 'Anton', value: "'Anton', sans-serif" },
  { key: 'righteous', label: 'Righteous', value: "'Righteous', sans-serif" },
  { key: 'pacifico', label: 'Pacifico', value: "'Pacifico', cursive" },
  { key: 'lobster', label: 'Lobster', value: "'Lobster', cursive" },
  { key: 'dancingscript', label: 'Dancing Script', value: "'Dancing Script', cursive" },
  { key: 'greatvibes', label: 'Great Vibes', value: "'Great Vibes', cursive" },
  { key: 'sacramento', label: 'Sacramento', value: "'Sacramento', cursive" },
  { key: 'playfair', label: 'Playfair Display', value: "'Playfair Display', serif" },
  { key: 'merriweather', label: 'Merriweather', value: "'Merriweather', serif" },
  { key: 'lora', label: 'Lora', value: "'Lora', serif" },
  { key: 'crimson', label: 'Crimson Text', value: "'Crimson Text', serif" },
  { key: 'cormorant', label: 'Cormorant Garamond', value: "'Cormorant Garamond', serif" },
  { key: 'cinzel', label: 'Cinzel', value: "'Cinzel', serif" },
  { key: 'georgia', label: 'Georgia', value: "Georgia, serif" },
  { key: 'times', label: 'Times New Roman', value: "'Times New Roman', serif" },
  { key: 'courier', label: 'Courier New', value: "'Courier New', monospace" },
  { key: 'sourcecodepro', label: 'Source Code Pro', value: "'Source Code Pro', monospace" },
  { key: 'jetbrains', label: 'JetBrains Mono', value: "'JetBrains Mono', monospace" },
];

const AVAILABLE_COLORS: string[] = [
  '#000000', '#1a1a1a', '#333333', '#4a4a4a', '#666666', '#808080', '#999999', '#b3b3b3', '#cccccc', '#e6e6e6', '#ffffff',
  '#2C3E50', '#34495E', '#1ABC9C', '#16A085', '#2ECC71', '#27AE60', '#3498DB', '#2980B9', '#9B59B6', '#8E44AD',
  '#E74C3C', '#C0392B', '#E67E22', '#D35400', '#F1C40F', '#F39C12', '#ECF0F1', '#BDC3C7', '#95A5A6', '#7F8C8D',
  '#D4AF37', '#BFA888', '#8B4513', '#A0522D', '#CD853F', '#DEB887', '#F5DEB3', '#FFE4B5', '#FFDAB9', '#FFE4C4',
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
];

const THEME_BACKGROUNDS: Record<string, string> = {
  default: '',
  light: 'var(--bg-light)',
  cream: 'var(--bg-cream)',
  white: 'var(--white)',
  dark: '#0b0f14',
  gradient: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))',
};

type LandingPageProps = {
  slugOverride?: string;
  contentOverride?: LandingPageContent | null;
  editorMode?: boolean;
  onContentChange?: (updater: (prev: LandingPageContent) => LandingPageContent) => void;
};

type TextStyleValue = {
  color?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
};

type EditableTextProps = {
  as: keyof JSX.IntrinsicElements;
  className?: string;
  value: string;
  enabled: boolean;
  onCommit: (next: string) => void;
  showPencil?: boolean;
  styleKey?: string;
  textStyle?: TextStyleValue;
  onStyleChange?: (style: TextStyleValue) => void;
};

const EditableText = ({ as, className, value, enabled, onCommit, showPencil = true, styleKey, textStyle, onStyleChange }: EditableTextProps) => {
  const spanRef = useRef<HTMLSpanElement>(null);
  const [showStylePopover, setShowStylePopover] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const el = spanRef.current;
    if (!el) return;
    if (document.activeElement === el) return;
    if ((el.textContent || '') !== value) {
      el.textContent = value;
    }
  }, [value, enabled]);

  useEffect(() => {
    if (!showStylePopover) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowStylePopover(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showStylePopover]);

  const commit = () => {
    const next = spanRef.current?.textContent ?? '';
    if (next !== value) onCommit(next);
  };

  const Tag = as as any;

  // Stili per il Tag (colore, fontFamily e fontSize)
  // Usa sia --font-scale (per hero-title che usa calc()) che fontSize em (per altri elementi)
  const tagStyle: CSSProperties & { '--font-scale'?: string } = {};
  if (textStyle?.color) tagStyle.color = textStyle.color;
  if (textStyle?.fontFamily) tagStyle.fontFamily = textStyle.fontFamily;
  if (textStyle?.fontWeight) tagStyle.fontWeight = textStyle.fontWeight;
  if (textStyle?.fontSize) {
    const scale = parseFloat(textStyle.fontSize.replace('em', ''));
    if (!isNaN(scale)) {
      // --font-scale per elementi che usano calc(px * var(--font-scale)) come hero-title
      tagStyle['--font-scale'] = String(scale);
      // fontSize em per elementi normali (header, ecc.)
      tagStyle.fontSize = `${scale}em`;
    }
  }

  return (
    <Tag className={`${className || ''}${enabled ? ' lp-editable' : ''}`} style={Object.keys(tagStyle).length > 0 ? tagStyle : undefined}>
      <span
        ref={spanRef}
        className="lp-editable__text"
        contentEditable={enabled}
        suppressContentEditableWarning
        onBlur={commit}
        onKeyDown={(e) => {
          if (!enabled) return;
          if (e.key === 'Enter') {
            e.preventDefault();
            (e.currentTarget as HTMLSpanElement).blur();
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            if (spanRef.current) spanRef.current.textContent = value;
            (e.currentTarget as HTMLSpanElement).blur();
          }
        }}
      >
        {value}
      </span>
      {enabled && showPencil && (
        <button
          type="button"
          className="lp-editable__btn"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (onStyleChange && styleKey) {
              setShowStylePopover((prev) => !prev);
            } else {
              spanRef.current?.focus();
            }
          }}
          onMouseDown={(e) => {
            if (!onStyleChange || !styleKey) {
              e.preventDefault();
              spanRef.current?.focus();
            }
          }}
        >
          <Pencil className="lp-editable__icon" />
        </button>
      )}
      {showStylePopover && onStyleChange && (
        <div
          ref={popoverRef}
          className="lp-editable-popover"
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
            background: '#ffffff',
            borderRadius: 12,
            boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
            padding: 16,
            minWidth: 300,
            maxWidth: 360,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Font</div>
            <select
              value={textStyle?.fontFamily || ''}
              onChange={(e) => onStyleChange({ ...textStyle, fontFamily: e.target.value || undefined })}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid #d1d5db',
                fontSize: 14,
                fontFamily: textStyle?.fontFamily || 'inherit',
                backgroundColor: '#ffffff',
                color: '#111827',
              }}
            >
              <option value="" style={{ backgroundColor: '#ffffff', color: '#111827' }}>Default</option>
              {AVAILABLE_FONTS.map((f) => (
                <option key={f.key} value={f.value} style={{ fontFamily: f.value, backgroundColor: '#ffffff', color: '#111827' }}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Dimensione</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.05"
                value={parseFloat(textStyle?.fontSize?.replace('em', '') || '1')}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onStyleChange({ ...textStyle, fontSize: val === 1 ? undefined : `${val}em` });
                }}
                style={{ flex: 1, cursor: 'pointer' }}
              />
              <span style={{ 
                minWidth: 50, 
                textAlign: 'center', 
                fontSize: 13, 
                fontWeight: 500,
                color: '#111827',
                backgroundColor: '#f3f4f6',
                padding: '4px 8px',
                borderRadius: 4,
              }}>
                {textStyle?.fontSize ? `${Math.round(parseFloat(textStyle.fontSize) * 100)}%` : '100%'}
              </span>
              <button
                type="button"
                onClick={() => onStyleChange({ ...textStyle, fontSize: undefined })}
                style={{
                  padding: '4px 8px',
                  borderRadius: 4,
                  border: '1px solid #d1d5db',
                  background: '#ffffff',
                  color: '#6b7280',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
                title="Reset dimensione"
              >
                Reset
              </button>
            </div>
            <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
              {[
                { label: '80%', value: '0.8em' },
                { label: '90%', value: '0.9em' },
                { label: '100%', value: undefined },
                { label: '110%', value: '1.1em' },
                { label: '120%', value: '1.2em' },
                { label: '150%', value: '1.5em' },
              ].map((size) => (
                <button
                  key={size.label}
                  type="button"
                  onClick={() => onStyleChange({ ...textStyle, fontSize: size.value })}
                  style={{
                    flex: 1,
                    padding: '4px 6px',
                    borderRadius: 4,
                    border: textStyle?.fontSize === size.value || (!textStyle?.fontSize && !size.value) ? '2px solid #2563eb' : '1px solid #d1d5db',
                    background: textStyle?.fontSize === size.value || (!textStyle?.fontSize && !size.value) ? '#eff6ff' : '#ffffff',
                    color: '#111827',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  {size.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Colore</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              <button
                type="button"
                onClick={() => onStyleChange({ ...textStyle, color: undefined })}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 4,
                  border: '2px solid #d1d5db',
                  background: 'linear-gradient(135deg, #fff 45%, #ff0000 45%, #ff0000 55%, #fff 55%)',
                  cursor: 'pointer',
                }}
                title="Reset colore"
              />
              {AVAILABLE_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => onStyleChange({ ...textStyle, color })}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 4,
                    border: textStyle?.color === color ? '2px solid #2563eb' : '1px solid #d1d5db',
                    background: color,
                    cursor: 'pointer',
                  }}
                  title={color}
                />
              ))}
            </div>
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="color"
                value={textStyle?.color || '#000000'}
                onChange={(e) => onStyleChange({ ...textStyle, color: e.target.value })}
                style={{ width: 32, height: 32, border: 'none', cursor: 'pointer' }}
              />
              <input
                type="text"
                value={textStyle?.color || ''}
                onChange={(e) => onStyleChange({ ...textStyle, color: e.target.value || undefined })}
                placeholder="#000000"
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: '1px solid #d1d5db',
                  fontSize: 13,
                  backgroundColor: '#ffffff',
                  color: '#111827',
                }}
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => {
                spanRef.current?.focus();
                setShowStylePopover(false);
              }}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid #d1d5db',
                background: '#f3f4f6',
                color: '#111827',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Modifica testo
            </button>
            <button
              type="button"
              onClick={() => setShowStylePopover(false)}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                border: 'none',
                background: '#2563eb',
                color: '#fff',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Chiudi
            </button>
          </div>
        </div>
      )}
    </Tag>
  );
};

const translations = {
  en: {
    nav: {
      services: 'Our Services',
      events: 'Events',
      about: 'About Us',
      contact: 'Contact',
      store: 'GO TO STORE'
    },
    hero: {
      title: 'Ibiza At Your Service',
      subtitle: 'Complete solutions for events and tourism in Ibiza',
      discover: 'Discover Services',
      book: 'Book Now'
    },
    features: {
      title: 'Our Services',
      subtitle: 'Complete solutions for events and tourism in Ibiza',
      kids: {
        title: 'Children\'s Parties',
        desc: 'Inflatable structures, entertainment and everything needed to make your children\'s party unforgettable. Safety and fun guaranteed.'
      },
      delivery: {
        title: 'Fast Delivery',
        desc: 'Express delivery service throughout Ibiza. Food, documents, packages and more. Track your order in real-time.'
      },
      eventProducts: {
        title: 'Event Products',
        desc: 'Everything you need for your perfect event. Party supplies, decorations, tableware, and event essentials. Quality products for DIY events.'
      },
      storage: {
        title: 'Tourist Storage',
        desc: 'Secure storage for tourists and island visitors. Store your luggage, equipment and bulky items safely while you enjoy Ibiza.'
      },
      diy: {
        title: 'DIY Service',
        desc: 'Create your perfect event yourself! Access our platform to order products, equipment and services. We deliver, you organize. Full control at your fingertips.'
      },
      workWithUs: {
        title: 'Work With Us',
        desc: 'Join our team! Delivery riders, event staff, drivers and more. Flexible schedules and competitive rates.',
        sectionTitle: 'Join Our Team in Ibiza',
        sectionSubtitle: 'Flexible opportunities for everyone who wants to work with us',
        zoneManager: {
          title: 'Zone Manager',
          desc: 'Manage a specific area of Ibiza. Coordinate deliveries, supervise riders, and ensure service quality. Leadership role with excellent earnings.'
        },
        rider: {
          title: 'Delivery Rider',
          desc: 'Deliver orders by bike or scooter. Flexible hours, work when you want. Perfect for students and anyone seeking extra income. Competitive pay per delivery.'
        },
        partner: {
          title: 'Service Partner',
          desc: 'Join our platform as a service provider. Offer your services (events, tours, equipment rental) to thousands of customers. We handle bookings and payments.'
        },
        benefits: {
          title: 'Why Work With Us?',
          flexibility: 'Total Flexibility',
          flexibilityDesc: 'Choose your own schedule',
          earnings: 'Competitive Earnings',
          earningsDesc: 'Fair pay and bonuses',
          support: '24/7 Support',
          supportDesc: 'Always here to help',
          growth: 'Career Growth',
          growthDesc: 'Advancement opportunities'
        },
        cta: 'Apply Now'
      },
    },
    howItWorks: {
      title: 'How It Works',
      subtitle: 'Simple and fast in 3 steps',
      step1: {
        title: 'Choose Service',
        desc: 'Browse our catalog and select the service that best suits your needs.'
      },
      step2: {
        title: 'Customize',
        desc: 'Personalize every detail of your event or experience with our experts.'
      },
      step3: {
        title: 'Enjoy',
        desc: 'Relax and enjoy. We take care of everything with professionalism.'
      }
    },
    showcase: {
      title: 'Featured Events',
      subtitle: 'Discover our most popular services',
      featured: 'FEATURED',
      book: 'Book',
      kidsParty: {
        badge: 'Kids Parties',
        title: 'Complete Party Package',
        desc: 'Giant inflatables, entertainment, decorations and catering. Everything included for a perfect party for up to 30 children.'
      },
      djSetup: {
        badge: 'Pro Rental',
        title: 'Professional DJ Setup',
        desc: '2000W audio system, professional mixer, multicolor LED lights and sound technician. Ideal for parties up to 200 people.'
      },
      vipTour: {
        badge: 'Exclusive Tour',
        title: 'Ibiza VIP Private Tour',
        desc: 'Expert guide, private transport, secret beaches and exclusive restaurants. Discover the real Ibiza in an unforgettable day.'
      }
    },
    about: {
      title: 'Why Choose Us',
      desc1: 'With years of experience in the events and tourism sector in Ibiza, we offer complete and personalized solutions for every need.',
      desc2: 'Our team of professionals is always available to make your experience unique and unforgettable.',
      stats: {
        events: 'Events Organized',
        clients: 'Satisfied Clients',
        years: 'Years of Experience'
      }
    },
    contact: {
      title: 'Contact Us',
      subtitle: 'We are here to help you',
      phone: 'Phone',
      email: 'Email',
      address: 'Address',
      addressText: 'Ibiza, Balearic Islands',
      callNow: 'Call Now',
      contactUs: 'Contact Us'
    },
    footer: {
      description: 'Event organization and tourism services in Ibiza',
      services: 'Services',
      kidsParties: 'Kids Parties',
      equipmentRental: 'Equipment Rental',
      touristGuides: 'Tourist Guides',
      storage: 'Storage',
      information: 'Information',
      aboutUs: 'About Us',
      contact: 'Contact',
      bookOnline: 'Book Online',
      followUs: 'Follow Us',
      rights: 'All rights reserved'
    },
    cta: {
      title: 'Ready to Start?',
      subtitle: 'Contact us today for a free consultation',
      button: 'Contact Us'
    }
  },
  it: {
    nav: {
      services: 'I Nostri Servizi',
      events: 'Eventi',
      about: 'Chi Siamo',
      contact: 'Contatti',
      store: 'VAI ALLO STORE'
    },
    hero: {
      title: 'Ibiza At Your Service',
      subtitle: 'Soluzioni complete per eventi e turismo a Ibiza',
      discover: 'Scopri i Servizi',
      book: 'Prenota'
    },
    features: {
      title: 'I Nostri Servizi',
      subtitle: 'Soluzioni complete per eventi e turismo a Ibiza',
      kids: {
        title: 'Feste per Bambini',
        desc: 'Strutture gonfiabili, animazione e tutto il necessario per rendere la festa dei tuoi bambini indimenticabile. Sicurezza e divertimento garantiti.'
      },
      delivery: {
        title: 'Consegne Rapide',
        desc: 'Servizio di consegna express in tutta Ibiza. Cibo, documenti, pacchi e altro. Traccia il tuo ordine in tempo reale.'
      },
      eventProducts: {
        title: 'Prodotti per Eventi',
        desc: 'Tutto ciò di cui hai bisogno per il tuo evento perfetto. Articoli per feste, decorazioni, stoviglie ed essenziali per eventi. Prodotti di qualità per eventi fai-da-te.'
      },
      storage: {
        title: 'Deposito Bagagli',
        desc: 'Deposito sicuro per turisti e visitatori dell\'isola. Conserva i tuoi bagagli, attrezzature e oggetti ingombranti in sicurezza mentre ti godi Ibiza.'
      },
      diy: {
        title: 'Servizio Fai-Da-Te',
        desc: 'Crea il tuo evento perfetto da solo! Accedi alla nostra piattaforma per ordinare prodotti, attrezzature e servizi. Noi consegniamo, tu organizzi. Controllo completo a portata di mano.'
      },
      workWithUs: {
        title: 'Lavora Con Noi',
        desc: 'Unisciti al nostro team! Rider per consegne, staff eventi, autisti e altro. Orari flessibili e compensi competitivi.',
        sectionTitle: 'Unisciti al Nostro Team a Ibiza',
        sectionSubtitle: 'Opportunità flessibili per tutti coloro che vogliono lavorare con noi',
        zoneManager: {
          title: 'Zone Manager',
          desc: 'Gestisci una zona specifica di Ibiza. Coordina le consegne, supervisiona i rider e garantisci la qualità del servizio. Ruolo di leadership con ottimi guadagni.'
        },
        rider: {
          title: 'Rider Consegne',
          desc: 'Consegna ordini in bici o scooter. Orari flessibili, lavora quando vuoi. Perfetto per studenti e chi cerca un reddito extra. Pagamento competitivo per consegna.'
        },
        partner: {
          title: 'Partner Servizi',
          desc: 'Entra nella nostra piattaforma come fornitore di servizi. Offri i tuoi servizi (eventi, tour, noleggio) a migliaia di clienti. Gestiamo prenotazioni e pagamenti.'
        },
        benefits: {
          title: 'Perché Lavorare Con Noi?',
          flexibility: 'Flessibilità Totale',
          flexibilityDesc: 'Scegli i tuoi orari',
          earnings: 'Guadagni Competitivi',
          earningsDesc: 'Pagamenti equi e bonus',
          support: 'Supporto 24/7',
          supportDesc: 'Sempre qui per aiutarti',
          growth: 'Crescita Professionale',
          growthDesc: 'Opportunità di avanzamento'
        },
        cta: 'Candidati Ora'
      },
    },
    howItWorks: {
      title: 'Come Funziona',
      subtitle: 'Semplice e veloce in 3 passi',
      step1: {
        title: 'Scegli il Servizio',
        desc: 'Esplora il nostro catalogo e seleziona il servizio più adatto alle tue esigenze.'
      },
      step2: {
        title: 'Personalizza',
        desc: 'Personalizza ogni dettaglio del tuo evento o esperienza con i nostri esperti.'
      },
      step3: {
        title: 'Goditi',
        desc: 'Rilassati e goditi il momento. Ci occupiamo di tutto noi con professionalità.'
      }
    },
    showcase: {
      title: 'Eventi in Evidenza',
      subtitle: 'Scopri i nostri servizi più richiesti',
      featured: 'IN EVIDENZA',
      book: 'Prenota',
      kidsParty: {
        badge: 'Feste Bambini',
        title: 'Pacchetto Festa Completo',
        desc: 'Gonfiabili giganti, animazione, decorazioni e catering. Tutto incluso per una festa perfetta fino a 30 bambini.'
      },
      djSetup: {
        badge: 'Noleggio Pro',
        title: 'Setup DJ Professionale',
        desc: 'Impianto audio 2000W, mixer professionale, luci LED multicolore e tecnico del suono. Ideale per feste fino a 200 persone.'
      },
      vipTour: {
        badge: 'Tour Esclusivo',
        title: 'Tour Privato Ibiza VIP',
        desc: 'Guida esperta, trasporto privato, spiagge segrete e ristoranti esclusivi. Scopri la vera Ibiza in un giorno indimenticabile.'
      }
    },
    about: {
      title: 'Perché Sceglierci',
      desc1: 'Con anni di esperienza nel settore eventi e turismo a Ibiza, offriamo soluzioni complete e personalizzate per ogni esigenza.',
      desc2: 'Il nostro team di professionisti è sempre disponibile per rendere la tua esperienza unica e indimenticabile.',
      stats: {
        events: 'Eventi Organizzati',
        clients: 'Clienti Soddisfatti',
        years: 'Anni di Esperienza'
      }
    },
    contact: {
      title: 'Contattaci',
      subtitle: 'Siamo qui per aiutarti',
      phone: 'Telefono',
      email: 'Email',
      address: 'Indirizzo',
      addressText: 'Ibiza, Isole Baleari',
      callNow: 'Chiama Ora',
      contactUs: 'Contattaci'
    },
    footer: {
      description: 'Organizzazione eventi e servizi turistici a Ibiza',
      services: 'Servizi',
      kidsParties: 'Feste Bambini',
      equipmentRental: 'Noleggio Attrezzature',
      touristGuides: 'Guide Turistiche',
      storage: 'Deposito',
      information: 'Informazioni',
      aboutUs: 'Chi Siamo',
      contact: 'Contatti',
      bookOnline: 'Prenota Online',
      followUs: 'Seguici',
      rights: 'Tutti i diritti riservati'
    },
    cta: {
      title: 'Pronto a Iniziare?',
      subtitle: 'Contattaci oggi per una consulenza gratuita',
      button: 'Contattaci'
    }
  },
  es: {
    nav: {
      services: 'Nuestros Servicios',
      events: 'Eventos',
      about: 'Sobre Nosotros',
      contact: 'Contacto',
      store: 'IR A LA TIENDA'
    },
    hero: {
      title: 'Ibiza At Your Service',
      subtitle: 'Soluciones completas para eventos y turismo en Ibiza',
      discover: 'Descubrir Servicios',
      book: 'Reservar'
    },
    features: {
      title: 'Nuestros Servicios',
      subtitle: 'Soluciones completas para eventos y turismo en Ibiza',
      kids: {
        title: 'Fiestas Infantiles',
        desc: 'Estructuras hinchables, animación y todo lo necesario para hacer la fiesta de tus niños inolvidable. Seguridad y diversión garantizadas.'
      },
      delivery: {
        title: 'Entregas Rápidas',
        desc: 'Servicio de entrega express en toda Ibiza. Comida, documentos, paquetes y más. Rastrea tu pedido en tiempo real.'
      },
      eventProducts: {
        title: 'Productos para Eventos',
        desc: 'Todo lo que necesitas para tu evento perfecto. Artículos de fiesta, decoraciones, vajilla y esenciales para eventos. Productos de calidad para eventos DIY.'
      },
      storage: {
        title: 'Almacenamiento Turístico',
        desc: 'Almacenamiento seguro para turistas y visitantes de la isla. Guarda tu equipaje, equipo y objetos voluminosos de forma segura mientras disfrutas de Ibiza.'
      },
      diy: {
        title: 'Servicio DIY',
        desc: '¡Crea tu evento perfecto tú mismo! Accede a nuestra plataforma para pedir productos, equipos y servicios. Nosotros entregamos, tú organizas. Control total a tu alcance.'
      },
      workWithUs: {
        title: 'Trabaja Con Nosotros',
        desc: 'Únete a nuestro equipo! Repartidores, personal de eventos, conductores y más. Horarios flexibles y tarifas competitivas.',
        sectionTitle: 'Únete a Nuestro Equipo en Ibiza',
        sectionSubtitle: 'Oportunidades flexibles para todos los que quieran trabajar con nosotros',
        zoneManager: {
          title: 'Zone Manager',
          desc: 'Gestiona una zona específica de Ibiza. Coordina entregas, supervisa repartidores y garantiza la calidad del servicio. Rol de liderazgo con excelentes ganancias.'
        },
        rider: {
          title: 'Repartidor',
          desc: 'Entrega pedidos en bici o scooter. Horarios flexibles, trabaja cuando quieras. Perfecto para estudiantes y quien busca ingresos extra. Pago competitivo por entrega.'
        },
        partner: {
          title: 'Partner de Servicios',
          desc: 'Únete a nuestra plataforma como proveedor de servicios. Ofrece tus servicios (eventos, tours, alquiler) a miles de clientes. Gestionamos reservas y pagos.'
        },
        benefits: {
          title: '¿Por Qué Trabajar Con Nosotros?',
          flexibility: 'Flexibilidad Total',
          flexibilityDesc: 'Elige tus horarios',
          earnings: 'Ganancias Competitivas',
          earningsDesc: 'Pagos justos y bonos',
          support: 'Soporte 24/7',
          supportDesc: 'Siempre aquí para ayudar',
          growth: 'Crecimiento Profesional',
          growthDesc: 'Oportunidades de avance'
        },
        cta: 'Aplicar Ahora'
      },
    },
    howItWorks: {
      title: 'Cómo Funciona',
      subtitle: 'Simple y rápido en 3 pasos',
      step1: {
        title: 'Elige el Servicio',
        desc: 'Explora nuestro catálogo y selecciona el servicio que mejor se adapte a tus necesidades.'
      },
      step2: {
        title: 'Personaliza',
        desc: 'Personaliza cada detalle de tu evento o experiencia con nuestros expertos.'
      },
      step3: {
        title: 'Disfruta',
        desc: 'Relájate y disfruta. Nos encargamos de todo con profesionalidad.'
      }
    },
    showcase: {
      title: 'Eventos Destacados',
      subtitle: 'Descubre nuestros servicios más solicitados',
      featured: 'DESTACADO',
      book: 'Reservar',
      kidsParty: {
        badge: 'Fiestas Infantiles',
        title: 'Paquete Fiesta Completo',
        desc: 'Hinchables gigantes, animación, decoraciones y catering. Todo incluido para una fiesta perfecta para hasta 30 niños.'
      },
      djSetup: {
        badge: 'Alquiler Pro',
        title: 'Setup DJ Profesional',
        desc: 'Sistema de audio 2000W, mezclador profesional, luces LED multicolor y técnico de sonido. Ideal para fiestas de hasta 200 personas.'
      },
      vipTour: {
        badge: 'Tour Exclusivo',
        title: 'Tour Privado Ibiza VIP',
        desc: 'Guía experto, transporte privado, playas secretas y restaurantes exclusivos. Descubre la verdadera Ibiza en un día inolvidable.'
      }
    },
    about: {
      title: 'Por Qué Elegirnos',
      desc1: 'Con años de experiencia en el sector de eventos y turismo en Ibiza, ofrecemos soluciones completas y personalizadas para cada necesidad.',
      desc2: 'Nuestro equipo de profesionales está siempre disponible para hacer tu experiencia única e inolvidable.',
      stats: {
        events: 'Eventos Organizados',
        clients: 'Clientes Satisfechos',
        years: 'Años de Experiencia'
      }
    },
    contact: {
      title: 'Contáctanos',
      subtitle: 'Estamos aquí para ayudarte',
      phone: 'Teléfono',
      email: 'Email',
      address: 'Dirección',
      addressText: 'Ibiza, Islas Baleares',
      callNow: 'Llamar Ahora',
      contactUs: 'Contáctanos'
    },
    footer: {
      description: 'Organización de eventos y servicios turísticos en Ibiza',
      services: 'Servicios',
      kidsParties: 'Fiestas Infantiles',
      equipmentRental: 'Alquiler de Equipos',
      touristGuides: 'Guías Turísticas',
      storage: 'Almacenamiento',
      information: 'Información',
      aboutUs: 'Sobre Nosotros',
      contact: 'Contacto',
      bookOnline: 'Reservar Online',
      followUs: 'Síguenos',
      rights: 'Todos los derechos reservados'
    },
    cta: {
      title: '¿Listo para Empezar?',
      subtitle: 'Contáctanos hoy para una consulta gratuita',
      button: 'Contáctanos'
    }
  }
};

const DEFAULT_NAVBAR_BACKGROUND = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1920&q=80';
const DEFAULT_HERO_SLIDES = [
  'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=1920&q=80',
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1920&q=80',
  'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=1920&q=80',
];

const DEFAULT_FEATURE_IMAGES: Record<string, string> = {
  kids: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&q=80',
  delivery: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&q=80',
  eventProducts: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400&q=80',
  storage: 'https://images.unsplash.com/photo-1553413077-190dd305871c?w=400&q=80',
  diy: 'https://images.unsplash.com/photo-1556740758-90de374c12ad?w=400&q=80',
  workWithUs: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=400&q=80',
};

const DEFAULT_JOB_IMAGES: Record<string, string> = {
  zoneManager: 'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=600&q=80',
  rider: 'https://images.unsplash.com/photo-1607853202273-797f1c22a38e?w=600&q=80',
  partner: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80',
};

const DEFAULT_SHOWCASE_IMAGES: Record<string, string> = {
  kidsParty: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=600&q=80',
  djSetup: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&q=80',
  vipTour: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&q=80',
};

const DEFAULT_ABOUT_IMAGE = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80';

const isPlainObject = (value: any) => value !== null && typeof value === 'object' && !Array.isArray(value);

const deepMerge = (base: any, override: any): any => {
  if (!isPlainObject(base)) return override ?? base;

  const result: any = { ...base };
  if (!isPlainObject(override)) return result;

  for (const key of Object.keys(override)) {
    const baseValue = base?.[key];
    const overrideValue = override?.[key];

    if (isPlainObject(baseValue) && isPlainObject(overrideValue)) {
      result[key] = deepMerge(baseValue, overrideValue);
    } else {
      result[key] = overrideValue;
    }
  }

  return result;
};

const normalizeStringArray = (value: any, fallback: string[]) => {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .filter((v) => typeof v === 'string')
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
  return cleaned.length > 0 ? cleaned : fallback;
};

const normalizeFeatureItems = (value: any, fallback: FeatureItem[]) => {
  if (!Array.isArray(value)) return fallback;

  const cleaned = value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const id = typeof (item as any).id === 'string' ? (item as any).id.trim() : '';
      if (!id) return null;

      return {
        id,
        title: typeof (item as any).title === 'string' ? (item as any).title : '',
        desc: typeof (item as any).desc === 'string' ? (item as any).desc : '',
      } as FeatureItem;
    })
    .filter((item): item is FeatureItem => Boolean(item));

  if (value.length > 0 && cleaned.length === 0) return fallback;
  return cleaned;
};

const buildLegacyFeatureItems = (translation: any): FeatureItem[] => {
  const featuresValue = translation?.features || {};
  return LEGACY_FEATURE_IDS
    .map((id) => {
      const entry = (featuresValue as any)?.[id];
      if (!entry || typeof entry !== 'object') return null;
      return {
        id,
        title: typeof (entry as any).title === 'string' ? (entry as any).title : '',
        desc: typeof (entry as any).desc === 'string' ? (entry as any).desc : '',
      } as FeatureItem;
    })
    .filter((item): item is FeatureItem => Boolean(item));
};

const buildLegacyShowcaseItems = (translation: any): ShowcaseItem[] => {
  const showcaseValue = translation?.showcase || {};
  return LEGACY_SHOWCASE_IDS
    .map((id) => {
      const entry = (showcaseValue as any)?.[id];
      if (!entry || typeof entry !== 'object') return null;
      return {
        id,
        badge: typeof (entry as any).badge === 'string' ? (entry as any).badge : '',
        title: typeof (entry as any).title === 'string' ? (entry as any).title : '',
        desc: typeof (entry as any).desc === 'string' ? (entry as any).desc : '',
      } as ShowcaseItem;
    })
    .filter((item): item is ShowcaseItem => Boolean(item));
};

const normalizeShowcaseItems = (value: any, fallback: ShowcaseItem[]): ShowcaseItem[] => {
  if (!Array.isArray(value)) return fallback;

  const cleaned = value
    .map((item: any, index: number) => {
      if (!item || typeof item !== 'object') return null;
      return {
        id: typeof item.id === 'string' && item.id ? item.id : `showcase_${index}`,
        badge: typeof item.badge === 'string' ? item.badge : '',
        title: typeof item.title === 'string' ? item.title : '',
        desc: typeof item.desc === 'string' ? item.desc : '',
      } as ShowcaseItem;
    })
    .filter((item): item is ShowcaseItem => Boolean(item));

  if (value.length > 0 && cleaned.length === 0) return fallback;
  return cleaned;
};

const buildLegacyJobItems = (translation: any): JobItem[] => {
  const workWithUsValue = translation?.features?.workWithUs || {};
  return LEGACY_JOB_IDS
    .map((id) => {
      const entry = (workWithUsValue as any)?.[id];
      if (!entry || typeof entry !== 'object') return null;
      return {
        id,
        title: typeof (entry as any).title === 'string' ? (entry as any).title : '',
        desc: typeof (entry as any).desc === 'string' ? (entry as any).desc : '',
      } as JobItem;
    })
    .filter((item): item is JobItem => Boolean(item));
};

const normalizeJobItems = (value: any, fallback: JobItem[]): JobItem[] => {
  if (!Array.isArray(value)) return fallback;

  const cleaned = value
    .map((item: any, index: number) => {
      if (!item || typeof item !== 'object') return null;
      return {
        id: typeof item.id === 'string' && item.id ? item.id : `job_${index}`,
        title: typeof item.title === 'string' ? item.title : '',
        desc: typeof item.desc === 'string' ? item.desc : '',
      } as JobItem;
    })
    .filter((item): item is JobItem => Boolean(item));

  if (value.length > 0 && cleaned.length === 0) return fallback;
  return cleaned;
};

const buildLegacyStepItems = (translation: any): HowItWorksStep[] => {
  const howItWorksValue = translation?.howItWorks || {};
  return LEGACY_STEP_IDS
    .map((id) => {
      const entry = (howItWorksValue as any)?.[id];
      if (!entry || typeof entry !== 'object') return null;
      return {
        id,
        title: typeof (entry as any).title === 'string' ? (entry as any).title : '',
        desc: typeof (entry as any).desc === 'string' ? (entry as any).desc : '',
      } as HowItWorksStep;
    })
    .filter((item): item is HowItWorksStep => Boolean(item));
};

const normalizeStepItems = (value: any, fallback: HowItWorksStep[]): HowItWorksStep[] => {
  if (!Array.isArray(value)) return fallback;

  const cleaned = value
    .map((item: any, index: number) => {
      if (!item || typeof item !== 'object') return null;
      return {
        id: typeof item.id === 'string' && item.id ? item.id : `step_${index}`,
        title: typeof item.title === 'string' ? item.title : '',
        desc: typeof item.desc === 'string' ? item.desc : '',
      } as HowItWorksStep;
    })
    .filter((item): item is HowItWorksStep => Boolean(item));

  if (value.length > 0 && cleaned.length === 0) return fallback;
  return cleaned;
};

const buildLegacyStatItems = (t: any, assets: any): AboutStatItem[] => {
  const statsObj = assets?.aboutStats || {};
  return LEGACY_STAT_IDS.map((id) => {
    const number = statsObj[id] || (id === 'events' ? '1200+' : id === 'clients' ? '5000+' : '8+');
    const label = t?.about?.stats?.[id] || id;
    return { id, number, label };
  });
};

const normalizeStatItems = (value: any, fallback: AboutStatItem[]): AboutStatItem[] => {
  if (!Array.isArray(value)) return fallback;

  const cleaned = value
    .map((item: any, index: number) => {
      if (!item || typeof item !== 'object') return null;
      return {
        id: typeof item.id === 'string' && item.id ? item.id : `stat_${index}`,
        number: typeof item.number === 'string' ? item.number : '',
        label: typeof item.label === 'string' ? item.label : '',
      } as AboutStatItem;
    })
    .filter((item): item is AboutStatItem => Boolean(item));

  if (value.length > 0 && cleaned.length === 0) return fallback;
  return cleaned;
};

export default function LandingPage({ slugOverride, contentOverride, editorMode, onContentChange }: LandingPageProps = {}) {
  const navigate = useNavigate();
  const { slug: slugParam } = useParams();
  const [searchParams] = useSearchParams();
  const slug = slugOverride || slugParam || 'home';
  const requestedState: LandingPageState =
    searchParams.get('preview') === 'draft' || searchParams.get('state') === 'draft' ? 'draft' : 'published';

  const [remoteContent, setRemoteContent] = useState<LandingPageContent | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [activeFeatureImageId, setActiveFeatureImageId] = useState<string | null>(null);
  const [activeJobImageId, setActiveJobImageId] = useState<string | null>(null);
  const [activeShowcaseImageId, setActiveShowcaseImageId] = useState<string | null>(null);
  const [aboutImageEditorOpen, setAboutImageEditorOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const loadedFontsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const textStylesObj = (contentOverride ?? remoteContent)?.assets?.textStyles;
    if (!textStylesObj || typeof textStylesObj !== 'object') return;

    const fontsToLoad = new Set<string>();
    Object.values(textStylesObj).forEach((style: any) => {
      if (style?.fontFamily) {
        const match = style.fontFamily.match(/^'([^']+)'/);
        if (match && match[1]) {
          const fontName = match[1];
          if (!loadedFontsRef.current.has(fontName)) {
            fontsToLoad.add(fontName);
          }
        }
      }
    });

    if (fontsToLoad.size > 0) {
      const families = Array.from(fontsToLoad).map((f) => f.replace(/ /g, '+')).join('&family=');
      const link = document.createElement('link');
      link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
      fontsToLoad.forEach((f) => loadedFontsRef.current.add(f));
    }
  }, [contentOverride, remoteContent]);

  useEffect(() => {
    if (contentOverride !== undefined) return;

    let isMounted = true;
    let unsubscribe: (() => void) | null = null;

    (async () => {
      try {
        unsubscribe = await subscribeLandingPageContent(slug, requestedState, (content) => {
          if (!isMounted) return;
          setRemoteContent(content);
        });
      } catch (error) {
        console.error('Error loading landing page content:', error);
        if (isMounted) setRemoteContent(null);
      }
    })();

    return () => {
      isMounted = false;
      if (unsubscribe) unsubscribe();
    };
  }, [slug, requestedState, contentOverride]);

  const effectiveContent = contentOverride !== undefined ? contentOverride : remoteContent;

  const mergedTranslations = {
    en: deepMerge(translations.en, effectiveContent?.translations?.en),
    it: deepMerge(translations.it, effectiveContent?.translations?.it),
    es: deepMerge(translations.es, effectiveContent?.translations?.es),
  };

  const t = (mergedTranslations as any)[language] || (translations as any)[language];
  const assets = effectiveContent?.assets || {};
  const links = effectiveContent?.links || {};

  const sections = effectiveContent?.sections || {};
  const isSectionEnabled = (key: string) => (sections as any)?.[key] !== false;

  const contact = effectiveContent?.contact || {};
  const socialLinks = links.socialLinks || {};

  const canEdit = Boolean(editorMode && onContentChange);
  const maintenanceMode = Boolean(effectiveContent?.maintenanceMode);
  const maintenanceCopy = MAINTENANCE_COPY[language];
  const heroTitle = maintenanceMode ? maintenanceCopy.title : t.hero.title;
  const heroSubtitle = maintenanceMode ? maintenanceCopy.subtitle : t.hero.subtitle;

  const updateTranslation = (lang: Language, path: Array<string | number>, value: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };
      const prevLangValue: any = (nextTranslations as any)[lang] || {};
      const nextLangValue: any = { ...(prevLangValue || {}) };

      let cursor: any = nextLangValue;
      for (let i = 0; i < path.length - 1; i += 1) {
        const key = path[i];
        const nextKey = path[i + 1];
        const existing = cursor?.[key];

        let container: any;
        if (typeof nextKey === 'number') {
          container = Array.isArray(existing) ? [...existing] : [];
        } else {
          container = isPlainObject(existing) ? { ...existing } : {};
        }

        cursor[key] = container;
        cursor = container;
      }

      const lastKey = path[path.length - 1];
      if (Array.isArray(cursor) && typeof lastKey === 'number') {
        cursor[lastKey] = value;
      } else {
        cursor[lastKey] = value;
      }

      (nextTranslations as any)[lang] = nextLangValue;

      return {
        ...prev,
        translations: nextTranslations,
      };
    });
  };

  const updateAssetField = (key: string, value: any) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const nextAssets: any = { ...(prev.assets || {}) };
      if (value === '' || value === null || value === undefined) {
        delete nextAssets[key];
      } else {
        nextAssets[key] = value;
      }

      return {
        ...prev,
        assets: nextAssets,
      };
    });
  };

  const updateContactField = (key: string, value: any) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const nextContact: any = { ...(prev.contact || {}) };
      if (value === '' || value === null || value === undefined) {
        delete nextContact[key];
      } else {
        nextContact[key] = value;
      }

      return {
        ...prev,
        contact: nextContact,
      };
    });
  };

  const updateLinkMapField = (
    mapKey: 'socialLinks' | 'workWithUsWhatsappMessages',
    key: string,
    value: string
  ) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const nextLinks: any = { ...(prev.links || {}) };
      const prevMap = isPlainObject((nextLinks as any)?.[mapKey]) ? ((nextLinks as any)?.[mapKey] as any) : {};
      const nextMap: Record<string, string> = { ...prevMap };

      if (value === '' || value === null || value === undefined) {
        delete nextMap[key];
      } else {
        nextMap[key] = value;
      }

      if (Object.keys(nextMap).length === 0) {
        delete nextLinks[mapKey];
      } else {
        nextLinks[mapKey] = nextMap;
      }

      return {
        ...prev,
        links: nextLinks,
      };
    });
  };

  const updateAssetImage = (key: 'jobImages' | 'showcaseImages', id: string, url: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const prevMap = isPlainObject((prev.assets as any)?.[key]) ? ((prev.assets as any)?.[key] as any) : {};
      const nextMap: Record<string, string> = { ...prevMap };

      if (!url) {
        delete nextMap[id];
      } else {
        nextMap[id] = url;
      }

      return {
        ...prev,
        assets: {
          ...(prev.assets || {}),
          [key]: nextMap,
        },
      };
    });
  };

  const textStyles = isPlainObject(assets.textStyles) ? (assets.textStyles as Record<string, TextStyleValue>) : {};

  const getTextStyle = (key: string): TextStyleValue | undefined => textStyles[key];

  const updateTextStyle = (key: string, style: TextStyleValue) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const prevTextStyles = isPlainObject(prev.assets?.textStyles) ? (prev.assets?.textStyles as any) : {};
      const nextTextStyles: Record<string, TextStyleValue> = { ...prevTextStyles };

      const hasValues = style.color || style.fontFamily || style.fontSize || style.fontWeight;
      if (!hasValues) {
        delete nextTextStyles[key];
      } else {
        nextTextStyles[key] = style;
      }

      const nextAssets: any = { ...(prev.assets || {}) };
      if (Object.keys(nextTextStyles).length === 0) {
        delete nextAssets.textStyles;
      } else {
        nextAssets.textStyles = nextTextStyles;
      }

      return {
        ...prev,
        assets: nextAssets,
      };
    });
  };

  const updateFeatureItemText = (lang: Language, id: string, field: 'title' | 'desc', value: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
      const currentItems = normalizeFeatureItems(
        (mergedLang as any)?.features?.items,
        buildLegacyFeatureItems(mergedLang)
      );

      const nextItems = currentItems.map((item) => (item.id === id ? { ...item, [field]: value } : item));

      const nextTranslations: any = { ...(prev.translations || {}) };
      const prevLangValue: any = (nextTranslations as any)[lang] || {};
      const nextLangValue: any = { ...(prevLangValue || {}) };
      const prevFeaturesValue: any = nextLangValue.features || {};
      const nextFeaturesValue: any = { ...(prevFeaturesValue || {}), items: nextItems };

      nextLangValue.features = nextFeaturesValue;
      (nextTranslations as any)[lang] = nextLangValue;

      return {
        ...prev,
        translations: nextTranslations,
      };
    });
  };

  const updateFeatureImage = (id: string, url: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const prevFeatureImages = isPlainObject(prev.assets?.featureImages) ? (prev.assets?.featureImages as any) : {};
      const nextFeatureImages: Record<string, string> = { ...prevFeatureImages };

      if (!url) {
        delete nextFeatureImages[id];
      } else {
        nextFeatureImages[id] = url;
      }

      return {
        ...prev,
        assets: {
          ...(prev.assets || {}),
          featureImages: nextFeatureImages,
        },
      };
    });
  };

  const addFeatureItem = () => {
    if (!onContentChange) return;

    const id = `service_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
    const placeholders: Record<Language, { title: string; desc: string }> = {
      en: { title: 'New Service', desc: 'Describe the service here.' },
      it: { title: 'Nuovo Servizio', desc: 'Descrivi qui il servizio.' },
      es: { title: 'Nuevo Servicio', desc: 'Describe el servicio aquí.' },
    };

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeFeatureItems(
          (mergedLang as any)?.features?.items,
          buildLegacyFeatureItems(mergedLang)
        );

        const nextItems = [
          ...currentItems,
          {
            id,
            title: placeholders[lang].title,
            desc: placeholders[lang].desc,
          },
        ];

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevFeaturesValue: any = nextLangValue.features || {};
        const nextFeaturesValue: any = { ...(prevFeaturesValue || {}), items: nextItems };

        nextLangValue.features = nextFeaturesValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      const prevFeatureImages = isPlainObject(prev.assets?.featureImages) ? (prev.assets?.featureImages as any) : {};
      const nextFeatureImages: Record<string, string> = {
        ...prevFeatureImages,
        [id]: DEFAULT_FEATURE_IMAGES.delivery,
      };

      return {
        ...prev,
        translations: nextTranslations,
        assets: {
          ...(prev.assets || {}),
          featureImages: nextFeatureImages,
        },
      };
    });

    setActiveFeatureImageId(id);
  };

  const removeFeatureItem = (id: string) => {
    if (!onContentChange) return;
    if (!window.confirm('Rimuovere questo servizio?')) return;

    if (activeFeatureImageId === id) setActiveFeatureImageId(null);

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeFeatureItems(
          (mergedLang as any)?.features?.items,
          buildLegacyFeatureItems(mergedLang)
        );

        const nextItems = currentItems.filter((item) => item.id !== id);

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevFeaturesValue: any = nextLangValue.features || {};
        const nextFeaturesValue: any = { ...(prevFeaturesValue || {}), items: nextItems };

        nextLangValue.features = nextFeaturesValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      const prevFeatureImages = isPlainObject(prev.assets?.featureImages) ? (prev.assets?.featureImages as any) : {};
      const nextFeatureImages: Record<string, string> = { ...prevFeatureImages };
      delete nextFeatureImages[id];

      return {
        ...prev,
        translations: nextTranslations,
        assets: {
          ...(prev.assets || {}),
          featureImages: nextFeatureImages,
        },
      };
    });
  };

  const updateShowcaseItemText = (lang: Language, id: string, field: 'badge' | 'title' | 'desc', value: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
      const currentItems = normalizeShowcaseItems(
        (mergedLang as any)?.showcase?.items,
        buildLegacyShowcaseItems(mergedLang)
      );

      const nextItems = currentItems.map((item) => (item.id === id ? { ...item, [field]: value } : item));

      const nextTranslations: any = { ...(prev.translations || {}) };
      const prevLangValue: any = (nextTranslations as any)[lang] || {};
      const nextLangValue: any = { ...(prevLangValue || {}) };
      const prevShowcaseValue: any = nextLangValue.showcase || {};
      const nextShowcaseValue: any = { ...(prevShowcaseValue || {}), items: nextItems };

      nextLangValue.showcase = nextShowcaseValue;
      (nextTranslations as any)[lang] = nextLangValue;

      return { ...prev, translations: nextTranslations };
    });
  };

  const addShowcaseItem = () => {
    if (!onContentChange) return;

    const id = `showcase_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
    const placeholders: Record<Language, { badge: string; title: string; desc: string }> = {
      en: { badge: 'New Event', title: 'Event Title', desc: 'Describe the event here.' },
      it: { badge: 'Nuovo Evento', title: 'Titolo Evento', desc: 'Descrivi qui l\'evento.' },
      es: { badge: 'Nuevo Evento', title: 'Título del Evento', desc: 'Describe el evento aquí.' },
    };

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeShowcaseItems(
          (mergedLang as any)?.showcase?.items,
          buildLegacyShowcaseItems(mergedLang)
        );

        const nextItems = [...currentItems, { id, ...placeholders[lang] }];

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevShowcaseValue: any = nextLangValue.showcase || {};
        const nextShowcaseValue: any = { ...(prevShowcaseValue || {}), items: nextItems };

        nextLangValue.showcase = nextShowcaseValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      const prevShowcaseImages = isPlainObject(prev.assets?.showcaseImages) ? (prev.assets?.showcaseImages as any) : {};
      return {
        ...prev,
        translations: nextTranslations,
        assets: { ...(prev.assets || {}), showcaseImages: { ...prevShowcaseImages, [id]: DEFAULT_SHOWCASE_IMAGES.kidsParty } },
      };
    });

    setActiveShowcaseImageId(id);
  };

  const removeShowcaseItem = (id: string) => {
    if (!onContentChange) return;
    if (!window.confirm('Rimuovere questo evento?')) return;

    if (activeShowcaseImageId === id) setActiveShowcaseImageId(null);

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeShowcaseItems(
          (mergedLang as any)?.showcase?.items,
          buildLegacyShowcaseItems(mergedLang)
        );

        const nextItems = currentItems.filter((item) => item.id !== id);

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevShowcaseValue: any = nextLangValue.showcase || {};
        const nextShowcaseValue: any = { ...(prevShowcaseValue || {}), items: nextItems };

        nextLangValue.showcase = nextShowcaseValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      const prevShowcaseImages = isPlainObject(prev.assets?.showcaseImages) ? (prev.assets?.showcaseImages as any) : {};
      const nextShowcaseImages: Record<string, string> = { ...prevShowcaseImages };
      delete nextShowcaseImages[id];

      return {
        ...prev,
        translations: nextTranslations,
        assets: { ...(prev.assets || {}), showcaseImages: nextShowcaseImages },
      };
    });
  };

  const updateJobItemText = (lang: Language, id: string, field: 'title' | 'desc', value: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
      const currentItems = normalizeJobItems(
        (mergedLang as any)?.features?.workWithUs?.items,
        buildLegacyJobItems(mergedLang)
      );

      const nextItems = currentItems.map((item) => (item.id === id ? { ...item, [field]: value } : item));

      const nextTranslations: any = { ...(prev.translations || {}) };
      const prevLangValue: any = (nextTranslations as any)[lang] || {};
      const nextLangValue: any = { ...(prevLangValue || {}) };
      const prevFeaturesValue: any = nextLangValue.features || {};
      const prevWorkWithUsValue: any = prevFeaturesValue.workWithUs || {};
      const nextWorkWithUsValue: any = { ...(prevWorkWithUsValue || {}), items: nextItems };

      nextLangValue.features = { ...(prevFeaturesValue || {}), workWithUs: nextWorkWithUsValue };
      (nextTranslations as any)[lang] = nextLangValue;

      return { ...prev, translations: nextTranslations };
    });
  };

  const addJobItem = () => {
    if (!onContentChange) return;

    const id = `job_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
    const placeholders: Record<Language, { title: string; desc: string }> = {
      en: { title: 'New Position', desc: 'Describe the job here.' },
      it: { title: 'Nuova Posizione', desc: 'Descrivi qui il lavoro.' },
      es: { title: 'Nueva Posición', desc: 'Describe el trabajo aquí.' },
    };

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeJobItems(
          (mergedLang as any)?.features?.workWithUs?.items,
          buildLegacyJobItems(mergedLang)
        );

        const nextItems = [...currentItems, { id, ...placeholders[lang] }];

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevFeaturesValue: any = nextLangValue.features || {};
        const prevWorkWithUsValue: any = prevFeaturesValue.workWithUs || {};
        const nextWorkWithUsValue: any = { ...(prevWorkWithUsValue || {}), items: nextItems };

        nextLangValue.features = { ...(prevFeaturesValue || {}), workWithUs: nextWorkWithUsValue };
        (nextTranslations as any)[lang] = nextLangValue;
      });

      const prevJobImages = isPlainObject(prev.assets?.jobImages) ? (prev.assets?.jobImages as any) : {};
      return {
        ...prev,
        translations: nextTranslations,
        assets: { ...(prev.assets || {}), jobImages: { ...prevJobImages, [id]: DEFAULT_JOB_IMAGES.rider } },
      };
    });

    setActiveJobImageId(id);
  };

  const removeJobItem = (id: string) => {
    if (!onContentChange) return;
    if (!window.confirm('Rimuovere questa posizione?')) return;

    if (activeJobImageId === id) setActiveJobImageId(null);

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeJobItems(
          (mergedLang as any)?.features?.workWithUs?.items,
          buildLegacyJobItems(mergedLang)
        );

        const nextItems = currentItems.filter((item) => item.id !== id);

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevFeaturesValue: any = nextLangValue.features || {};
        const prevWorkWithUsValue: any = prevFeaturesValue.workWithUs || {};
        const nextWorkWithUsValue: any = { ...(prevWorkWithUsValue || {}), items: nextItems };

        nextLangValue.features = { ...(prevFeaturesValue || {}), workWithUs: nextWorkWithUsValue };
        (nextTranslations as any)[lang] = nextLangValue;
      });

      const prevJobImages = isPlainObject(prev.assets?.jobImages) ? (prev.assets?.jobImages as any) : {};
      const nextJobImages: Record<string, string> = { ...prevJobImages };
      delete nextJobImages[id];

      return {
        ...prev,
        translations: nextTranslations,
        assets: { ...(prev.assets || {}), jobImages: nextJobImages },
      };
    });
  };

  const updateStepItemText = (lang: Language, id: string, field: 'title' | 'desc', value: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
      const currentItems = normalizeStepItems(
        (mergedLang as any)?.howItWorks?.items,
        buildLegacyStepItems(mergedLang)
      );

      const nextItems = currentItems.map((item) => (item.id === id ? { ...item, [field]: value } : item));

      const nextTranslations: any = { ...(prev.translations || {}) };
      const prevLangValue: any = (nextTranslations as any)[lang] || {};
      const nextLangValue: any = { ...(prevLangValue || {}) };
      const prevHowItWorksValue: any = nextLangValue.howItWorks || {};
      const nextHowItWorksValue: any = { ...(prevHowItWorksValue || {}), items: nextItems };

      nextLangValue.howItWorks = nextHowItWorksValue;
      (nextTranslations as any)[lang] = nextLangValue;

      return { ...prev, translations: nextTranslations };
    });
  };

  const addStepItem = () => {
    if (!onContentChange) return;

    const id = `step_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
    const placeholders: Record<Language, { title: string; desc: string }> = {
      en: { title: 'New Step', desc: 'Describe the step here.' },
      it: { title: 'Nuovo Step', desc: 'Descrivi qui lo step.' },
      es: { title: 'Nuevo Paso', desc: 'Describe el paso aquí.' },
    };

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeStepItems(
          (mergedLang as any)?.howItWorks?.items,
          buildLegacyStepItems(mergedLang)
        );

        const nextItems = [...currentItems, { id, ...placeholders[lang] }];

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevHowItWorksValue: any = nextLangValue.howItWorks || {};
        const nextHowItWorksValue: any = { ...(prevHowItWorksValue || {}), items: nextItems };

        nextLangValue.howItWorks = nextHowItWorksValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      return { ...prev, translations: nextTranslations };
    });
  };

  const removeStepItem = (id: string) => {
    if (!onContentChange) return;
    if (!window.confirm('Rimuovere questo step?')) return;

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeStepItems(
          (mergedLang as any)?.howItWorks?.items,
          buildLegacyStepItems(mergedLang)
        );

        const nextItems = currentItems.filter((item) => item.id !== id);

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevHowItWorksValue: any = nextLangValue.howItWorks || {};
        const nextHowItWorksValue: any = { ...(prevHowItWorksValue || {}), items: nextItems };

        nextLangValue.howItWorks = nextHowItWorksValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      return { ...prev, translations: nextTranslations };
    });
  };

  const updateStatItemText = (lang: Language, id: string, field: 'number' | 'label', value: string) => {
    if (!onContentChange) return;

    onContentChange((prev) => {
      const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
      const currentItems = normalizeStatItems(
        (mergedLang as any)?.about?.statsItems,
        buildLegacyStatItems(mergedLang, prev.assets)
      );

      const nextItems = currentItems.map((item) => (item.id === id ? { ...item, [field]: value } : item));

      const nextTranslations: any = { ...(prev.translations || {}) };
      const prevLangValue: any = (nextTranslations as any)[lang] || {};
      const nextLangValue: any = { ...(prevLangValue || {}) };
      const prevAboutValue: any = nextLangValue.about || {};
      const nextAboutValue: any = { ...(prevAboutValue || {}), statsItems: nextItems };

      nextLangValue.about = nextAboutValue;
      (nextTranslations as any)[lang] = nextLangValue;

      return { ...prev, translations: nextTranslations };
    });
  };

  const addStatItem = () => {
    if (!onContentChange) return;

    const id = `stat_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
    const placeholders: Record<Language, { number: string; label: string }> = {
      en: { number: '100+', label: 'New Stat' },
      it: { number: '100+', label: 'Nuova Stat' },
      es: { number: '100+', label: 'Nueva Stat' },
    };

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeStatItems(
          (mergedLang as any)?.about?.statsItems,
          buildLegacyStatItems(mergedLang, prev.assets)
        );

        const nextItems = [...currentItems, { id, ...placeholders[lang] }];

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevAboutValue: any = nextLangValue.about || {};
        const nextAboutValue: any = { ...(prevAboutValue || {}), statsItems: nextItems };

        nextLangValue.about = nextAboutValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      return { ...prev, translations: nextTranslations };
    });
  };

  const removeStatItem = (id: string) => {
    if (!onContentChange) return;
    if (!window.confirm('Rimuovere questa statistica?')) return;

    onContentChange((prev) => {
      const nextTranslations: any = { ...(prev.translations || {}) };

      (['en', 'it', 'es'] as Language[]).forEach((lang) => {
        const mergedLang = deepMerge((translations as any)[lang], (prev.translations as any)?.[lang]);
        const currentItems = normalizeStatItems(
          (mergedLang as any)?.about?.statsItems,
          buildLegacyStatItems(mergedLang, prev.assets)
        );

        const nextItems = currentItems.filter((item) => item.id !== id);

        const prevLangValue: any = (nextTranslations as any)[lang] || {};
        const nextLangValue: any = { ...(prevLangValue || {}) };
        const prevAboutValue: any = nextLangValue.about || {};
        const nextAboutValue: any = { ...(prevAboutValue || {}), statsItems: nextItems };

        nextLangValue.about = nextAboutValue;
        (nextTranslations as any)[lang] = nextLangValue;
      });

      return { ...prev, translations: nextTranslations };
    });
  };

  const phoneDisplay = contact.phoneDisplay || '+34 663 095 555';
  const phoneHref = contact.phoneHref || 'tel:+34663095555';

  const whatsappNumber = String(contact.whatsappNumber || '34663095555').replace(/\D/g, '');
  const footerWhatsappNumber = String(contact.footerWhatsappNumber || whatsappNumber).replace(/\D/g, '');

  const emailDisplay = contact.emailDisplay || 'Coming soon...';
  const emailHref = contact.emailHref || '';

  const addressDetail = contact.addressDetail || t.contact.addressText;
  const countryText = contact.countryText || 'Spain';

  const buildWhatsappUrl = (number: string, text?: string) => {
    const cleaned = String(number || '').replace(/\D/g, '');
    if (!cleaned) return '#';
    if (text && text.trim().length > 0) {
      return `https://wa.me/${cleaned}?text=${encodeURIComponent(text)}`;
    }
    return `https://wa.me/${cleaned}`;
  };

  const heroSlides = normalizeStringArray(assets.heroSlides, DEFAULT_HERO_SLIDES);
  const slides = heroSlides.length;

  const featureImages = {
    ...DEFAULT_FEATURE_IMAGES,
    ...(isPlainObject(assets.featureImages) ? assets.featureImages : {}),
  } as Record<string, string>;

  const legacyFeatureItems = buildLegacyFeatureItems(t);
  const featureItems = normalizeFeatureItems((t as any)?.features?.items, legacyFeatureItems);

  const legacyShowcaseItems = buildLegacyShowcaseItems(t);
  const showcaseItems = normalizeShowcaseItems((t as any)?.showcase?.items, legacyShowcaseItems);

  const legacyJobItems = buildLegacyJobItems(t);
  const jobItems = normalizeJobItems((t as any)?.features?.workWithUs?.items, legacyJobItems);

  const legacyStepItems = buildLegacyStepItems(t);
  const stepItems = normalizeStepItems((t as any)?.howItWorks?.items, legacyStepItems);

  const legacyStatItems = buildLegacyStatItems(t, assets);
  const statItems = normalizeStatItems((t as any)?.about?.statsItems, legacyStatItems);

  const jobImages = {
    ...DEFAULT_JOB_IMAGES,
    ...(isPlainObject(assets.jobImages) ? assets.jobImages : {}),
  } as Record<string, string>;

  const showcaseImages = {
    ...DEFAULT_SHOWCASE_IMAGES,
    ...(isPlainObject(assets.showcaseImages) ? assets.showcaseImages : {}),
  } as Record<string, string>;

  const aboutImage = assets.aboutImage || DEFAULT_ABOUT_IMAGE;

  const navbarBackground = assets.navbarBackground || DEFAULT_NAVBAR_BACKGROUND;
  const theme = effectiveContent?.theme || {};
  const paletteKey = typeof theme.palette === 'string' && theme.palette ? theme.palette : 'default';
  const palette = THEME_PALETTES[paletteKey] || THEME_PALETTES.default;
  const fontFamily = THEME_FONTS[theme.font || ''] || theme.font || THEME_FONTS.inter;
  const pageBackground = THEME_BACKGROUNDS[theme.pageBackground || ''] || theme.pageBackground || THEME_BACKGROUNDS.default;

  const landingPageStyle = {
    ['--navbar-background-image' as any]: `url('${navbarBackground}')`,
    ['--primary-color' as any]: palette.primaryColor,
    ['--secondary-color' as any]: palette.secondaryColor,
    ['--accent-gold' as any]: palette.accentGold,
    ['--text-dark' as any]: palette.textDark,
    ['--text-light' as any]: palette.textLight,
    ['--bg-light' as any]: palette.bgLight,
    ['--bg-cream' as any]: palette.bgCream,
    ['--white' as any]: palette.white,
    ...(pageBackground ? { background: pageBackground } : {}),
    ...(fontFamily ? { fontFamily } : {}),
  } as CSSProperties;

  const logoText = assets.logoText || 'IbizaAtYourService';
  const logoImageUrl = assets.logoImageUrl || '/icon.png';

  const storeUrl = links.storeUrl || '/welcome';
  const openStore = () => {
    if (editorMode) return;
    if (storeUrl.startsWith('/')) {
      navigate(storeUrl);
      return;
    }

    window.location.href = storeUrl;
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides);
    }, 5000);

    return () => clearInterval(timer);
  }, [slides]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 100);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const menuButton = document.querySelector('.mobile-menu-btn');
      
      if (menuRef.current && 
          !menuRef.current.contains(target) && 
          menuButton && 
          !menuButton.contains(target)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSlideChange = (index: number) => {
    setCurrentSlide(index);
  };

  return (
    <div className={`landing-page${editorMode ? ' lp-editor-mode' : ''}`} style={landingPageStyle}>
      {/* Navigation */}
      {!maintenanceMode && (
        <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
          <div className="nav-container">
            <div className="nav-logo">
              <img src={logoImageUrl} alt={logoText} className="logo-img" />
              <EditableText
                as="span"
                className="logo-text"
                value={logoText}
                enabled={canEdit}
                onCommit={(next) => updateAssetField('logoText', next)}
                styleKey="navLogoText"
                textStyle={getTextStyle('navLogoText')}
                onStyleChange={(style) => updateTextStyle('navLogoText', style)}
              />
            </div>
            
            <div className="nav-links">
              {isSectionEnabled('features') && (
                <a
                  href="#features"
                  className="nav-link"
                  onClick={(e) => {
                    if (editorMode) e.preventDefault();
                  }}
                >
                  <EditableText
                    as="span"
                    value={t.nav.services}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['nav', 'services'], next)}
                  />
                </a>
              )}
              {isSectionEnabled('showcase') && (
                <a
                  href="#showcase"
                  className="nav-link"
                  onClick={(e) => {
                    if (editorMode) e.preventDefault();
                  }}
                >
                  <EditableText
                    as="span"
                    value={t.nav.events}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['nav', 'events'], next)}
                  />
                </a>
              )}
              {isSectionEnabled('about') && (
                <a
                  href="#about"
                  className="nav-link"
                  onClick={(e) => {
                    if (editorMode) e.preventDefault();
                  }}
                >
                  <EditableText
                    as="span"
                    value={t.nav.about}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['nav', 'about'], next)}
                  />
                </a>
              )}
              {isSectionEnabled('contact') && (
                <a
                  href="#contact"
                  className="nav-link"
                  onClick={(e) => {
                    if (editorMode) e.preventDefault();
                  }}
                >
                  <EditableText
                    as="span"
                    value={t.nav.contact}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['nav', 'contact'], next)}
                  />
                </a>
              )}
            </div>
            
            <div className="nav-actions">
              <button onClick={openStore} className="btn-primary">
                <EditableText
                  as="span"
                  value={t.nav.store}
                  enabled={canEdit}
                  showPencil={false}
                  onCommit={(next) => updateTranslation(language, ['nav', 'store'], next)}
                />
              </button>
            </div>
            
            <button 
              className="mobile-menu-btn" 
              onClick={() => setShowMenu(!showMenu)}
            >
              <span style={{ transform: showMenu ? 'rotate(45deg) translateY(10px)' : 'none' }}></span>
              <span style={{ opacity: showMenu ? 0 : 1, width: showMenu ? 0 : 24, overflow: 'hidden' }}></span>
              <span style={{ transform: showMenu ? 'rotate(-45deg) translateY(-10px)' : 'none' }}></span>
            </button>
          </div>
        </nav>
      )}

      {/* Mobile Menu */}
      {!maintenanceMode && (
        <div className={`mobile-menu ${showMenu ? 'active' : ''}`} ref={menuRef}>
          {isSectionEnabled('features') && (
            <a
              href="#features"
              className="mobile-link"
              onClick={(e) => {
                if (editorMode) {
                  e.preventDefault();
                  return;
                }
                setShowMenu(false);
              }}
            >
              <Package className="mobile-link-icon" />
              <EditableText
                as="span"
                value={t.nav.services}
                enabled={canEdit}
                showPencil={false}
                onCommit={(next) => updateTranslation(language, ['nav', 'services'], next)}
              />
            </a>
          )}
          {isSectionEnabled('showcase') && (
            <a
              href="#showcase"
              className="mobile-link"
              onClick={(e) => {
                if (editorMode) {
                  e.preventDefault();
                  return;
                }
                setShowMenu(false);
              }}
            >
              <Calendar className="mobile-link-icon" />
              <EditableText
                as="span"
                value={t.nav.events}
                enabled={canEdit}
                showPencil={false}
                onCommit={(next) => updateTranslation(language, ['nav', 'events'], next)}
              />
            </a>
          )}
          {isSectionEnabled('about') && (
            <a
              href="#about"
              className="mobile-link"
              onClick={(e) => {
                if (editorMode) {
                  e.preventDefault();
                  return;
                }
                setShowMenu(false);
              }}
            >
              <Info className="mobile-link-icon" />
              <EditableText
                as="span"
                value={t.nav.about}
                enabled={canEdit}
                showPencil={false}
                onCommit={(next) => updateTranslation(language, ['nav', 'about'], next)}
              />
            </a>
          )}
          {isSectionEnabled('contact') && (
            <a
              href="#contact"
              className="mobile-link"
              onClick={(e) => {
                if (editorMode) {
                  e.preventDefault();
                  return;
                }
                setShowMenu(false);
              }}
            >
              <MessageCircle className="mobile-link-icon" />
              <EditableText
                as="span"
                value={t.nav.contact}
                enabled={canEdit}
                showPencil={false}
                onCommit={(next) => updateTranslation(language, ['nav', 'contact'], next)}
              />
            </a>
          )}
          <button onClick={openStore} className="mobile-link-primary">
            <Store className="mobile-link-icon" />
            <EditableText
              as="span"
              value={t.nav.store}
              enabled={canEdit}
              showPencil={false}
              onCommit={(next) => updateTranslation(language, ['nav', 'store'], next)}
            />
          </button>
        </div>
      )}

      {/* Hero Section */}
      {(maintenanceMode || isSectionEnabled('hero')) && (
        <section className="hero" id="hero">
        <div className="hero-background">
          {heroSlides.map((slideUrl, index) => (
            <div
              key={slideUrl || index}
              className={`hero-slide ${currentSlide === index ? 'active' : ''}`}
              style={{ backgroundImage: `url('${slideUrl}')` }}
            />
          ))}
        </div>
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <EditableText
            as="h1"
            className="hero-title"
            value={heroTitle}
            enabled={canEdit && !maintenanceMode}
            onCommit={(next) => updateTranslation(language, ['hero', 'title'], next)}
            styleKey="heroTitle"
            textStyle={getTextStyle('heroTitle')}
            onStyleChange={(style) => updateTextStyle('heroTitle', style)}
          />
          <EditableText
            as="p"
            className="hero-subtitle"
            value={heroSubtitle}
            enabled={canEdit && !maintenanceMode}
            onCommit={(next) => updateTranslation(language, ['hero', 'subtitle'], next)}
            styleKey="heroSubtitle"
            textStyle={getTextStyle('heroSubtitle')}
            onStyleChange={(style) => updateTextStyle('heroSubtitle', style)}
          />
          {!maintenanceMode && (
            <div className="hero-actions">
              <button onClick={openStore} className="btn-hero-primary">
                {t.hero.book}
              </button>
              {isSectionEnabled('features') && <a href="#features" className="btn-hero-secondary">{t.hero.discover}</a>}
            </div>
          )}
          <div className="language-switcher">
            <button 
              className={`lang-btn ${language === 'it' ? 'active' : ''}`}
              onClick={() => setLanguage('it')}
            >
              IT
            </button>
            <button 
              className={`lang-btn ${language === 'en' ? 'active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button 
              className={`lang-btn ${language === 'es' ? 'active' : ''}`}
              onClick={() => setLanguage('es')}
            >
              ES
            </button>
          </div>
        </div>
        <div className="hero-indicators">
          {heroSlides.map((_, index) => (
            <span
              key={index}
              className={`indicator ${currentSlide === index ? 'active' : ''}`}
              onClick={() => handleSlideChange(index)}
            />
          ))}
        </div>
        </section>
      )}

      {/* Features Section */}
      {!maintenanceMode && isSectionEnabled('features') && (
      <section className="features" id="features">
        <div className="container">
          <div className="section-header">
            <EditableText
              as="h2"
              className="section-title"
              value={t.features.title}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['features', 'title'], next)}
            />
            <EditableText
              as="p"
              className="section-subtitle"
              value={t.features.subtitle}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['features', 'subtitle'], next)}
            />
          </div>
          
          {canEdit && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
              <button
                type="button"
                onClick={addFeatureItem}
                className="btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <Plus size={16} />
                Aggiungi servizio
              </button>
            </div>
          )}

          <div className="features-grid">
            {featureItems.map((feature) => {
              const imageUrl = featureImages[feature.id] || DEFAULT_FEATURE_IMAGES.delivery;

              return (
                <div key={feature.id} className="feature-card">
                  <div
                    className="feature-image"
                    style={{ backgroundImage: `url('${imageUrl}')`, position: 'relative' }}
                  >
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveFeatureImageId((current) => (current === feature.id ? null : feature.id))
                          }
                          style={{
                            position: 'absolute',
                            top: 12,
                            right: 12,
                            width: 34,
                            height: 34,
                            borderRadius: 9999,
                            border: '1px solid rgba(255,255,255,0.6)',
                            background: 'rgba(0,0,0,0.35)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                          title="Modifica immagine"
                        >
                          <ImageIcon size={18} color="#ffffff" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFeatureItem(feature.id)}
                          style={{
                            position: 'absolute',
                            top: 12,
                            left: 12,
                            width: 34,
                            height: 34,
                            borderRadius: 9999,
                            border: '1px solid rgba(255,255,255,0.6)',
                            background: 'rgba(0,0,0,0.35)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                          title="Rimuovi servizio"
                        >
                          <Trash2 size={18} color="#ffffff" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="feature-content">
                    <EditableText
                      as="h3"
                      className="feature-title"
                      value={feature.title}
                      enabled={canEdit}
                      onCommit={(next) => updateFeatureItemText(language, feature.id, 'title', next)}
                    />
                    <EditableText
                      as="p"
                      className="feature-description"
                      value={feature.desc}
                      enabled={canEdit}
                      onCommit={(next) => updateFeatureItemText(language, feature.id, 'desc', next)}
                    />
                  </div>

                  {canEdit && activeFeatureImageId === feature.id && (
                    <div style={{ padding: 16, borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 8,
                        }}
                      >
                        <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Immagine servizio</div>
                        <button
                          type="button"
                          onClick={() => setActiveFeatureImageId(null)}
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 9999,
                            border: '1px solid rgba(0,0,0,0.1)',
                            background: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                          title="Chiudi"
                        >
                          <X size={18} />
                        </button>
                      </div>
                      <ImageUpload
                        currentImage={featureImages[feature.id]}
                        onImageUploaded={(url) => updateFeatureImage(feature.id, url)}
                        folder={`landingPages/${slug}/features/${feature.id}`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* How It Works Section */}
      {!maintenanceMode && isSectionEnabled('howItWorks') && (
      <section className="how-it-works" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <EditableText
              as="h2"
              className="section-title"
              value={t.howItWorks.title}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['howItWorks', 'title'], next)}
            />
            <EditableText
              as="p"
              className="section-subtitle"
              value={t.howItWorks.subtitle}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['howItWorks', 'subtitle'], next)}
            />
          </div>
          
          <div className="steps-grid">
            {stepItems.map((step, index) => (
              <div key={step.id} className="step" style={{ position: 'relative' }}>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => removeStepItem(step.id)}
                    style={{
                      position: 'absolute',
                      top: -8,
                      right: -8,
                      width: 24,
                      height: 24,
                      borderRadius: 9999,
                      border: '1px solid rgba(0,0,0,0.1)',
                      background: 'rgba(220,38,38,0.9)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      zIndex: 3,
                    }}
                    title="Rimuovi step"
                  >
                    <Trash2 size={12} color="#ffffff" />
                  </button>
                )}
                <div className="step-number">{index + 1}</div>
                <EditableText
                  as="h3"
                  className="step-title"
                  value={step.title}
                  enabled={canEdit}
                  onCommit={(next) => updateStepItemText(language, step.id, 'title', next)}
                />
                <EditableText
                  as="p"
                  className="step-description"
                  value={step.desc}
                  enabled={canEdit}
                  onCommit={(next) => updateStepItemText(language, step.id, 'desc', next)}
                />
              </div>
            ))}
            {canEdit && (
              <button
                type="button"
                onClick={addStepItem}
                className="step"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 180,
                  border: '2px dashed #d1d5db',
                  background: '#f9fafb',
                  cursor: 'pointer',
                  borderRadius: 16,
                }}
              >
                <Plus size={28} color="#9ca3af" />
                <span style={{ marginTop: 8, color: '#6b7280', fontSize: 14 }}>Aggiungi step</span>
              </button>
            )}
          </div>
        </div>
      </section>
      )}

      {/* Work With Us Section */}
      {!maintenanceMode && isSectionEnabled('workWithUs') && (
      <section className="work-with-us-section" id="work-with-us">
        <div className="container">
          <div className="section-header">
            <EditableText
              as="h2"
              className="section-title"
              value={t.features.workWithUs.sectionTitle}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'sectionTitle'], next)}
            />
            <EditableText
              as="p"
              className="section-subtitle"
              value={t.features.workWithUs.sectionSubtitle}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'sectionSubtitle'], next)}
            />
          </div>

          {/* Job Opportunities Grid */}
          <div className="jobs-grid">
            {jobItems.map((job) => {
              const jobIcon = job.id === 'zoneManager' ? <Briefcase className="w-12 h-12 text-white" /> :
                              job.id === 'rider' ? <Bike className="w-12 h-12 text-white" /> :
                              job.id === 'partner' ? <Users className="w-12 h-12 text-white" /> :
                              <Briefcase className="w-12 h-12 text-white" />;
              const jobWhatsappMessage = (links.workWithUsWhatsappMessages as any)?.[job.id] || `Hi! I want to apply for ${job.title}`;
              return (
                <div key={job.id} className="job-card" style={{ position: 'relative' }}>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => removeJobItem(job.id)}
                      style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        width: 28,
                        height: 28,
                        borderRadius: 9999,
                        border: '1px solid rgba(255,255,255,0.6)',
                        background: 'rgba(220,38,38,0.8)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        zIndex: 3,
                      }}
                      title="Rimuovi posizione"
                    >
                      <Trash2 size={14} color="#ffffff" />
                    </button>
                  )}
                  <div className="job-image" style={{ backgroundImage: `url('${jobImages[job.id] || DEFAULT_JOB_IMAGES.rider}')` }}>
                    <div className="job-overlay">{jobIcon}</div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setActiveJobImageId((current) => (current === job.id ? null : job.id))}
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          width: 34,
                          height: 34,
                          borderRadius: 9999,
                          border: '1px solid rgba(255,255,255,0.6)',
                          background: 'rgba(0,0,0,0.35)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          zIndex: 2,
                        }}
                        title="Modifica immagine"
                      >
                        <ImageIcon size={18} color="#ffffff" />
                      </button>
                    )}
                  </div>
                  <div className="job-content">
                    <EditableText
                      as="h3"
                      className="job-title"
                      value={job.title}
                      enabled={canEdit}
                      onCommit={(next) => updateJobItemText(language, job.id, 'title', next)}
                    />
                    <EditableText
                      as="p"
                      className="job-description"
                      value={job.desc}
                      enabled={canEdit}
                      onCommit={(next) => updateJobItemText(language, job.id, 'desc', next)}
                    />
                    <button
                      onClick={() => {
                        if (editorMode) return;
                        window.location.href = buildWhatsappUrl(whatsappNumber, jobWhatsappMessage);
                      }}
                      className="job-apply-btn"
                    >
                      <EditableText
                        as="span"
                        value={t.features.workWithUs.cta}
                        enabled={canEdit}
                        showPencil={false}
                        onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'cta'], next)}
                      />
                    </button>
                    {canEdit && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: 12,
                          borderRadius: 16,
                          border: '1px dashed rgba(0,0,0,0.15)',
                          background: 'rgba(249,250,251,0.8)',
                          textAlign: 'left',
                        }}
                      >
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#111827', marginBottom: 6 }}>
                          Messaggio WhatsApp
                        </div>
                        <EditableText
                          as="p"
                          value={jobWhatsappMessage}
                          enabled={canEdit}
                          onCommit={(next) => updateLinkMapField('workWithUsWhatsappMessages', job.id, next)}
                        />
                      </div>
                    )}
                  </div>
                  {canEdit && activeJobImageId === job.id && (
                    <div style={{ padding: 16, borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Immagine lavoro</div>
                        <button
                          type="button"
                          onClick={() => setActiveJobImageId(null)}
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 9999,
                            border: '1px solid rgba(0,0,0,0.1)',
                            background: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                          title="Chiudi"
                        >
                          <X size={18} />
                        </button>
                      </div>
                      <ImageUpload
                        currentImage={jobImages[job.id] || DEFAULT_JOB_IMAGES.rider}
                        onImageUploaded={(url) => updateAssetImage('jobImages', job.id, url)}
                        folder={`landingPages/${slug}/jobs/${job.id}`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
            {canEdit && (
              <button
                type="button"
                onClick={addJobItem}
                className="job-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 280,
                  border: '2px dashed #d1d5db',
                  background: '#f9fafb',
                  cursor: 'pointer',
                  borderRadius: 16,
                }}
              >
                <Plus size={32} color="#9ca3af" />
                <span style={{ marginTop: 8, color: '#6b7280', fontSize: 14 }}>Aggiungi posizione</span>
              </button>
            )}
          </div>

          {/* Benefits Section */}
          <div className="benefits-section">
            <EditableText
              as="h3"
              className="benefits-title"
              value={t.features.workWithUs.benefits.title}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'benefits', 'title'], next)}
            />
            <div className="benefits-grid">
              <div className="benefit-card">
                <div className="benefit-header">
                  <Clock className="benefit-icon text-blue-600" />
                  <EditableText
                    as="h4"
                    className="benefit-name"
                    value={t.features.workWithUs.benefits.flexibility}
                    enabled={canEdit}
                    onCommit={(next) =>
                      updateTranslation(language, ['features', 'workWithUs', 'benefits', 'flexibility'], next)
                    }
                  />
                </div>
                <EditableText
                  as="p"
                  className="benefit-desc"
                  value={t.features.workWithUs.benefits.flexibilityDesc}
                  enabled={canEdit}
                  onCommit={(next) =>
                    updateTranslation(language, ['features', 'workWithUs', 'benefits', 'flexibilityDesc'], next)
                  }
                />
              </div>
              <div className="benefit-card">
                <div className="benefit-header">
                  <DollarSign className="benefit-icon text-green-600" />
                  <EditableText
                    as="h4"
                    className="benefit-name"
                    value={t.features.workWithUs.benefits.earnings}
                    enabled={canEdit}
                    onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'benefits', 'earnings'], next)}
                  />
                </div>
                <EditableText
                  as="p"
                  className="benefit-desc"
                  value={t.features.workWithUs.benefits.earningsDesc}
                  enabled={canEdit}
                  onCommit={(next) =>
                    updateTranslation(language, ['features', 'workWithUs', 'benefits', 'earningsDesc'], next)
                  }
                />
              </div>
              <div className="benefit-card">
                <div className="benefit-header">
                  <Headphones className="benefit-icon text-purple-600" />
                  <EditableText
                    as="h4"
                    className="benefit-name"
                    value={t.features.workWithUs.benefits.support}
                    enabled={canEdit}
                    onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'benefits', 'support'], next)}
                  />
                </div>
                <EditableText
                  as="p"
                  className="benefit-desc"
                  value={t.features.workWithUs.benefits.supportDesc}
                  enabled={canEdit}
                  onCommit={(next) =>
                    updateTranslation(language, ['features', 'workWithUs', 'benefits', 'supportDesc'], next)
                  }
                />
              </div>
              <div className="benefit-card">
                <div className="benefit-header">
                  <TrendingUp className="benefit-icon text-orange-600" />
                  <EditableText
                    as="h4"
                    className="benefit-name"
                    value={t.features.workWithUs.benefits.growth}
                    enabled={canEdit}
                    onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'benefits', 'growth'], next)}
                  />
                </div>
                <EditableText
                  as="p"
                  className="benefit-desc"
                  value={t.features.workWithUs.benefits.growthDesc}
                  enabled={canEdit}
                  onCommit={(next) => updateTranslation(language, ['features', 'workWithUs', 'benefits', 'growthDesc'], next)}
                />
              </div>
            </div>
          </div>

        </div>
      </section>
      )}

      {/* Showcase Section */}
      {!maintenanceMode && isSectionEnabled('showcase') && (
      <section className="showcase" id="showcase">
        <div className="container">
          <div className="section-header">
            <EditableText
              as="h2"
              className="section-title"
              value={t.showcase.title}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['showcase', 'title'], next)}
            />
            <EditableText
              as="p"
              className="section-subtitle"
              value={t.showcase.subtitle}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['showcase', 'subtitle'], next)}
            />
          </div>
          
          <div className="showcase-grid">
            {showcaseItems.map((item) => (
              <div key={item.id} className="showcase-card" style={{ position: 'relative' }}>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => removeShowcaseItem(item.id)}
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      width: 28,
                      height: 28,
                      borderRadius: 9999,
                      border: '1px solid rgba(255,255,255,0.6)',
                      background: 'rgba(220,38,38,0.8)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      zIndex: 3,
                    }}
                    title="Rimuovi evento"
                  >
                    <Trash2 size={14} color="#ffffff" />
                  </button>
                )}
                <div 
                  className="showcase-image" 
                  style={{ backgroundImage: `url('${showcaseImages[item.id] || DEFAULT_SHOWCASE_IMAGES.kidsParty}')`, position: 'relative' }}
                >
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setActiveShowcaseImageId((current) => (current === item.id ? null : item.id))}
                      style={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        width: 34,
                        height: 34,
                        borderRadius: 9999,
                        border: '1px solid rgba(255,255,255,0.6)',
                        background: 'rgba(0,0,0,0.35)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        zIndex: 2,
                      }}
                      title="Modifica immagine"
                    >
                      <ImageIcon size={18} color="#ffffff" />
                    </button>
                  )}
                </div>
                <div className="showcase-content">
                  <EditableText
                    as="span"
                    className="showcase-badge"
                    value={item.badge}
                    enabled={canEdit}
                    onCommit={(next) => updateShowcaseItemText(language, item.id, 'badge', next)}
                  />
                  <EditableText
                    as="h3"
                    className="showcase-title"
                    value={item.title}
                    enabled={canEdit}
                    onCommit={(next) => updateShowcaseItemText(language, item.id, 'title', next)}
                  />
                  <EditableText
                    as="p"
                    className="showcase-description"
                    value={item.desc}
                    enabled={canEdit}
                    onCommit={(next) => updateShowcaseItemText(language, item.id, 'desc', next)}
                  />
                  <div className="showcase-footer">
                    <button onClick={openStore} className="showcase-btn">
                      <EditableText
                        as="span"
                        value={t.showcase.book}
                        enabled={canEdit}
                        showPencil={false}
                        onCommit={(next) => updateTranslation(language, ['showcase', 'book'], next)}
                      />
                    </button>
                  </div>
                </div>
                {canEdit && activeShowcaseImageId === item.id && (
                  <div style={{ padding: 16, borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Immagine showcase</div>
                      <button
                        type="button"
                        onClick={() => setActiveShowcaseImageId(null)}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 9999,
                          border: '1px solid rgba(0,0,0,0.1)',
                          background: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                        title="Chiudi"
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <ImageUpload
                      currentImage={showcaseImages[item.id] || DEFAULT_SHOWCASE_IMAGES.kidsParty}
                      onImageUploaded={(url) => updateAssetImage('showcaseImages', item.id, url)}
                      folder={`landingPages/${slug}/showcase/${item.id}`}
                    />
                  </div>
                )}
              </div>
            ))}
            {canEdit && (
              <button
                type="button"
                onClick={addShowcaseItem}
                className="showcase-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 280,
                  border: '2px dashed #d1d5db',
                  background: '#f9fafb',
                  cursor: 'pointer',
                  borderRadius: 16,
                }}
              >
                <Plus size={32} color="#9ca3af" />
                <span style={{ marginTop: 8, color: '#6b7280', fontSize: 14 }}>Aggiungi evento</span>
              </button>
            )}
          </div>
          
          <div className="showcase-cta">
            <button onClick={openStore} className="btn-showcase">
              <EditableText
                as="span"
                value={t.hero.discover}
                enabled={canEdit}
                showPencil={false}
                onCommit={(next) => updateTranslation(language, ['hero', 'discover'], next)}
              />
            </button>
          </div>
        </div>
      </section>
      )}

      {/* About Section */}
      {!maintenanceMode && isSectionEnabled('about') && (
      <section className="about" id="about">
        <div className="container">
          <div className="about-content">
            <div className="about-text">
              <EditableText
                as="h2"
                className="about-title"
                value={t.about.title}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['about', 'title'], next)}
              />
              <EditableText
                as="p"
                className="about-description"
                value={t.about.desc1}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['about', 'desc1'], next)}
              />
              <EditableText
                as="p"
                className="about-description"
                value={t.about.desc2}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['about', 'desc2'], next)}
              />
              <div className="about-stats">
                {statItems.map((stat) => (
                  <div key={stat.id} className="stat" style={{ position: 'relative' }}>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => removeStatItem(stat.id)}
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -6,
                          width: 20,
                          height: 20,
                          borderRadius: 9999,
                          border: '1px solid rgba(0,0,0,0.1)',
                          background: 'rgba(220,38,38,0.9)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          zIndex: 3,
                        }}
                        title="Rimuovi statistica"
                      >
                        <Trash2 size={10} color="#ffffff" />
                      </button>
                    )}
                    <EditableText
                      as="div"
                      className="stat-number"
                      value={stat.number}
                      enabled={canEdit}
                      onCommit={(next) => updateStatItemText(language, stat.id, 'number', next)}
                    />
                    <EditableText
                      as="div"
                      className="stat-label"
                      value={stat.label}
                      enabled={canEdit}
                      onCommit={(next) => updateStatItemText(language, stat.id, 'label', next)}
                    />
                  </div>
                ))}
                {canEdit && (
                  <button
                    type="button"
                    onClick={addStatItem}
                    className="stat"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: 80,
                      border: '2px dashed #d1d5db',
                      background: '#f9fafb',
                      cursor: 'pointer',
                      borderRadius: 12,
                    }}
                  >
                    <Plus size={20} color="#9ca3af" />
                    <span style={{ marginTop: 4, color: '#6b7280', fontSize: 12 }}>Aggiungi</span>
                  </button>
                )}
              </div>
            </div>
            <div className="about-image" style={{ position: 'relative' }}>
              <img 
                src={aboutImage} 
                alt="IbizaAtYourService Eventi" 
              />
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setAboutImageEditorOpen((o) => !o)}
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    width: 34,
                    height: 34,
                    borderRadius: 9999,
                    border: '1px solid rgba(255,255,255,0.6)',
                    background: 'rgba(0,0,0,0.35)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 2,
                  }}
                  title="Modifica immagine"
                >
                  <ImageIcon size={18} color="#ffffff" />
                </button>
              )}
              {canEdit && aboutImageEditorOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 54,
                    right: 12,
                    background: '#ffffff',
                    borderRadius: 12,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                    padding: 16,
                    zIndex: 10,
                    minWidth: 260,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Immagine About</div>
                    <button
                      type="button"
                      onClick={() => setAboutImageEditorOpen(false)}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9999,
                        border: '1px solid rgba(0,0,0,0.1)',
                        background: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                      title="Chiudi"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <ImageUpload
                    currentImage={aboutImage}
                    onImageUploaded={(url) => updateAssetField('aboutImage', url)}
                    folder={`landingPages/${slug}/about`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* CTA Section */}
      {!maintenanceMode && isSectionEnabled('cta') && (
      <section className="cta">
        <div className="container">
          <div className="cta-content">
            <EditableText
              as="h2"
              className="cta-title"
              value={t.cta.title}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['cta', 'title'], next)}
            />
            <EditableText
              as="p"
              className="cta-subtitle"
              value={t.cta.subtitle}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['cta', 'subtitle'], next)}
            />
            <button onClick={openStore} className="btn-cta">
              <EditableText
                as="span"
                value={t.cta.button}
                enabled={canEdit}
                showPencil={false}
                onCommit={(next) => updateTranslation(language, ['cta', 'button'], next)}
              />
            </button>
          </div>
        </div>
      </section>
      )}

      {/* Contact Section */}
      {!maintenanceMode && isSectionEnabled('contact') && (
      <section className="contact" id="contact">
        <div className="container">
          <div className="section-header">
            <EditableText
              as="h2"
              className="section-title"
              value={t.contact.title}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['contact', 'title'], next)}
            />
            <EditableText
              as="p"
              className="section-subtitle"
              value={t.contact.subtitle}
              enabled={canEdit}
              onCommit={(next) => updateTranslation(language, ['contact', 'subtitle'], next)}
            />
          </div>
          <div className="contact-grid">
            <div className="contact-card">
              <div className="contact-icon-wrapper">
                <Phone className="w-8 h-8 text-blue-600" />
              </div>
              <EditableText
                as="h3"
                className="contact-title"
                value={t.contact.phone}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['contact', 'phone'], next)}
              />
              {canEdit ? (
                <EditableText
                  as="span"
                  className="contact-phone-number"
                  value={phoneDisplay}
                  enabled={canEdit}
                  onCommit={(next) => updateContactField('phoneDisplay', next)}
                />
              ) : (
                <a href={phoneHref} className="contact-phone-number">{phoneDisplay}</a>
              )}
              <button
                onClick={() => { if (!editorMode) window.location.href = phoneHref; }}
                className="contact-btn contact-btn-phone"
              >
                <Phone className="w-4 h-4" />
                <EditableText
                  as="span"
                  value={t.contact.callNow}
                  enabled={canEdit}
                  showPencil={false}
                  onCommit={(next) => updateTranslation(language, ['contact', 'callNow'], next)}
                />
              </button>
            </div>
            <div className="contact-card">
              <div className="contact-icon-wrapper">
                <Mail className="w-8 h-8 text-green-600" />
              </div>
              <EditableText
                as="h3"
                className="contact-title"
                value={t.contact.email}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['contact', 'email'], next)}
              />
              {canEdit ? (
                <EditableText
                  as="span"
                  className="contact-info text-gray-600"
                  value={emailDisplay}
                  enabled={canEdit}
                  onCommit={(next) => updateContactField('emailDisplay', next)}
                />
              ) : emailHref ? (
                <a href={emailHref} className="contact-info text-gray-600">{emailDisplay}</a>
              ) : (
                <p className="contact-info text-gray-600">{emailDisplay}</p>
              )}
              <button
                onClick={() => { if (!editorMode) window.location.href = buildWhatsappUrl(whatsappNumber); }}
                className="contact-btn contact-btn-whatsapp"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                WhatsApp
              </button>
            </div>
            <div className="contact-card">
              <div className="contact-icon-wrapper">
                <MapPin className="w-8 h-8 text-orange-600" />
              </div>
              <EditableText
                as="h3"
                className="contact-title"
                value={t.contact.address}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['contact', 'address'], next)}
              />
              <EditableText
                as="p"
                className="contact-info"
                value={addressDetail}
                enabled={canEdit}
                onCommit={(next) => updateContactField('addressDetail', next)}
              />
              <EditableText
                as="p"
                className="contact-detail"
                value={countryText}
                enabled={canEdit}
                onCommit={(next) => updateContactField('countryText', next)}
              />
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Footer */}
      {!maintenanceMode && isSectionEnabled('footer') && (
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <EditableText
                as="h4"
                className="footer-title"
                value={logoText}
                enabled={canEdit}
                onCommit={(next) => updateAssetField('logoText', next)}
              />
              <EditableText
                as="p"
                className="footer-text"
                value={t.footer.description}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['footer', 'description'], next)}
              />
            </div>
            
            {isSectionEnabled('features') && (
              <div className="footer-section">
                <EditableText
                  as="h4"
                  className="footer-title"
                  value={t.footer.services}
                  enabled={canEdit}
                  onCommit={(next) => updateTranslation(language, ['footer', 'services'], next)}
                />
                <a
                  href="#features"
                  className="footer-link"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  <EditableText
                    as="span"
                    value={t.footer.kidsParties}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['footer', 'kidsParties'], next)}
                  />
                </a>
                <a
                  href="#features"
                  className="footer-link"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  <EditableText
                    as="span"
                    value={t.footer.equipmentRental}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['footer', 'equipmentRental'], next)}
                  />
                </a>
                <a
                  href="#features"
                  className="footer-link"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  <EditableText
                    as="span"
                    value={t.footer.touristGuides}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['footer', 'touristGuides'], next)}
                  />
                </a>
                <a
                  href="#features"
                  className="footer-link"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  <EditableText
                    as="span"
                    value={t.footer.storage}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['footer', 'storage'], next)}
                  />
                </a>
              </div>
            )}
            
            <div className="footer-section">
              <EditableText
                as="h4"
                className="footer-title"
                value={t.footer.information}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['footer', 'information'], next)}
              />
              {isSectionEnabled('about') && (
                <a
                  href="#about"
                  className="footer-link"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  <EditableText
                    as="span"
                    value={t.footer.aboutUs}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['footer', 'aboutUs'], next)}
                  />
                </a>
              )}
              {isSectionEnabled('contact') && (
                <a
                  href="#contact"
                  className="footer-link"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  <EditableText
                    as="span"
                    value={t.footer.contact}
                    enabled={canEdit}
                    showPencil={false}
                    onCommit={(next) => updateTranslation(language, ['footer', 'contact'], next)}
                  />
                </a>
              )}
              <button onClick={openStore} className="footer-link">
                <EditableText
                  as="span"
                  value={t.footer.bookOnline}
                  enabled={canEdit}
                  showPencil={false}
                  onCommit={(next) => updateTranslation(language, ['footer', 'bookOnline'], next)}
                />
              </button>
            </div>
            
            <div className="footer-section">
              <EditableText
                as="h4"
                className="footer-title"
                value={t.footer.followUs}
                enabled={canEdit}
                onCommit={(next) => updateTranslation(language, ['footer', 'followUs'], next)}
              />
              <div className="social-links">
                <a
                  href={socialLinks.facebook || '#'}
                  className="social-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  Facebook
                </a>
                <a
                  href={socialLinks.instagram || '#'}
                  className="social-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  Instagram
                </a>
                <a
                  href={socialLinks.whatsapp || buildWhatsappUrl(footerWhatsappNumber)}
                  className="social-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => { if (editorMode) e.preventDefault(); }}
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
          
          <div className="footer-bottom">
            <p>&copy; {new Date().getFullYear()} {logoText}. <EditableText as="span" value={t.footer.rights} enabled={canEdit} showPencil={false} onCommit={(next) => updateTranslation(language, ['footer', 'rights'], next)} />.</p>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
