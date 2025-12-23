import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, Plus, RefreshCw, Save, PanelLeftClose, PanelLeftOpen, Code, X, RotateCcw, FileText, HelpCircle } from 'lucide-react';
import UserHeader from '../components/UserHeader';
import BrandLogo from '../components/BrandLogo';
import ImageUpload from '../components/ImageUpload';
import LandingPage from './LandingPage';
import { getFirebaseAuth } from '../config/firebase';
import type { LandingPageContent, LandingPageDoc } from '../services/landingPagesService';
import { getLandingPage, listLandingPages, publishLandingPage, saveLandingPageDraft } from '../services/landingPagesService';

const buildEmptyContent = (): LandingPageContent => ({
  translations: {},
  assets: {},
  contact: {},
  sections: {},
  links: {},
});

const normalizeSlug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-');

export default function LandingPageEditor() {
  const navigate = useNavigate();

  const [pages, setPages] = useState<LandingPageDoc[]>([]);
  const [loadingPages, setLoadingPages] = useState(true);
  const [loadingPage, setLoadingPage] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState('home');
  const [newSlug, setNewSlug] = useState('');

  const [pageDoc, setPageDoc] = useState<LandingPageDoc | null>(null);
  const [title, setTitle] = useState('');
  const [draft, setDraft] = useState<LandingPageContent>(buildEmptyContent());
  const [draftJson, setDraftJson] = useState('');
  const [draftJsonError, setDraftJsonError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showLeftPanel, setShowLeftPanel] = useState(false);
  const [showJsonEditor, setShowJsonEditor] = useState(false);
  const [showSlugPanel, setShowSlugPanel] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const previewPublishedUrl = useMemo(() => {
    if (selectedSlug === 'home') return '/';
    return `/p/${encodeURIComponent(selectedSlug)}`;
  }, [selectedSlug]);

  const previewDraftUrl = useMemo(
    () => `${previewPublishedUrl}${previewPublishedUrl.includes('?') ? '&' : '?'}preview=draft`,
    [previewPublishedUrl]
  );

  const refreshPages = async () => {
    setLoadingPages(true);
    setError(null);

    try {
      const list = await listLandingPages();
      setPages(list);
    } catch (e: any) {
      setError(e?.message || 'Errore durante il caricamento delle landing pages');
    } finally {
      setLoadingPages(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoadingPages(true);
      setError(null);
      try {
        const list = await listLandingPages();
        if (cancelled) return;

        setPages(list);
        setSelectedSlug((prev) => {
          const prevExists = list.some((p) => p.slug === prev);
          if (prevExists) return prev;
          const homeExists = list.some((p) => p.slug === 'home');
          if (homeExists) return 'home';
          return list[0]?.slug || 'home';
        });
      } catch (e: any) {
        if (cancelled) return;
        setError(e?.message || 'Errore durante il caricamento delle landing pages');
      } finally {
        if (!cancelled) setLoadingPages(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoadingPage(true);
      setError(null);
      setDraftJsonError(null);

      try {
        const doc = await getLandingPage(selectedSlug);
        if (cancelled) return;

        setPageDoc(doc);
        setTitle(doc?.title || selectedSlug);
        const nextDraft = doc?.draft || buildEmptyContent();
        setDraft(nextDraft);
        setDraftJson(JSON.stringify(nextDraft, null, 2));
        setDirty(false);
        setLastSavedAt(doc?.updatedAt || null);
      } catch (e: any) {
        if (cancelled) return;

        setPageDoc(null);
        setTitle(selectedSlug);
        const nextDraft = buildEmptyContent();
        setDraft(nextDraft);
        setDraftJson(JSON.stringify(nextDraft, null, 2));
        setDirty(false);
        setLastSavedAt(null);
        setError(e?.message || 'Errore durante il caricamento della pagina');
      } finally {
        if (!cancelled) setLoadingPage(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  const handleCreateOrSelect = () => {
    const slug = normalizeSlug(newSlug);
    if (!slug) return;

    const exists = pages.some((p) => p.slug === slug);
    if (!exists) {
      setPageDoc(null);
      setTitle(slug);
      const nextDraft = buildEmptyContent();
      setDraft(nextDraft);
      setDraftJson(JSON.stringify(nextDraft, null, 2));
      setDirty(true);
      setLastSavedAt(null);
    }

    setSelectedSlug(slug);
    setNewSlug('');
  };

  const handleDraftJsonChange = (value: string) => {
    setDraftJson(value);
    setDirty(true);

    try {
      const parsed = JSON.parse(value);
      setDraft(parsed);
      setDraftJsonError(null);
    } catch {
      setDraftJsonError('JSON non valido');
    }
  };

  const updateDraft = (updater: (prev: LandingPageContent) => LandingPageContent) => {
    setDraft((prev) => {
      const next = updater(prev);
      setDraftJson(JSON.stringify(next, null, 2));
      setDraftJsonError(null);
      return next;
    });
    setDirty(true);
  };

  const handleSaveDraft = async () => {
    if (draftJsonError) return;

    setSaving(true);
    setError(null);
    try {
      const auth = getFirebaseAuth();
      const user = auth.currentUser;

      await saveLandingPageDraft(selectedSlug, draft, {
        userId: user?.uid,
        userEmail: user?.email || undefined,
        title: title || selectedSlug,
      });

      const now = new Date().toISOString();
      setDirty(false);
      setLastSavedAt(now);

      await refreshPages();
      const updated = await getLandingPage(selectedSlug);
      setPageDoc(updated);
    } catch (e: any) {
      setError(e?.message || 'Errore durante il salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    setError(null);
    try {
      const auth = getFirebaseAuth();
      const user = auth.currentUser;

      await publishLandingPage(selectedSlug, {
        userId: user?.uid,
        userEmail: user?.email || undefined,
        title: title || selectedSlug,
      });

      await refreshPages();
      const updated = await getLandingPage(selectedSlug);
      setPageDoc(updated);
    } catch (e: any) {
      setError(e?.message || 'Errore durante la pubblicazione');
    } finally {
      setPublishing(false);
    }
  };

  const statusLabel = useMemo(() => {
    if (loadingPage) return 'Caricamento pagina...';
    if (saving) return 'Salvataggio...';
    if (dirty) return 'Modifiche non salvate';
    if (lastSavedAt) return `Salvato: ${new Date(lastSavedAt).toLocaleString()}`;
    return 'Non salvato';
  }, [dirty, lastSavedAt, loadingPage, saving]);

  const handleResetToDefault = () => {
    const emptyContent = buildEmptyContent();
    setDraft(emptyContent);
    setDraftJson(JSON.stringify(emptyContent, null, 2));
    setDraftJsonError(null);
    setDirty(true);
    setShowResetConfirm(false);
  };

  const showAdvancedPanels = showSlugPanel || showLeftPanel || showJsonEditor;

  return (
    <div className="min-h-screen bg-white">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <button
                onClick={() => navigate('/superuser')}
                className="flex items-center gap-1 sm:gap-2 text-gray-600 hover:text-gray-900 transition-colors flex-shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-medium hidden sm:inline">Dashboard</span>
              </button>
              <div className="hidden sm:block">
                <BrandLogo size="lg" textColor="text-red-600" subtitle="Landing Page Editor" />
              </div>
            </div>
            <UserHeader forceLightTheme={true} />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Landing Page Editor</h1>
            <p className="mt-2 text-gray-600">
              Qui potrai modificare contenuti, immagini e sezioni della pagina vetrina con Draft + Publish.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={refreshPages}
              disabled={loadingPages}
              type="button"
              className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loadingPages ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* Guida contestuale */}
        <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
          {showAdvancedPanels ? (
            <>
              <div className="font-semibold text-gray-900">Come usare l'editor (in 4 step)</div>
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                <div>
                  <span className="font-medium">1) Scegli una pagina (slug)</span>
                  <div className="text-xs text-gray-600">
                    Lo slug decide l'URL: <span className="font-mono">home</span> = <span className="font-mono">/</span>, gli altri = <span className="font-mono">/p/slug</span>.
                  </div>
                </div>
                <div>
                  <span className="font-medium">2) Modifica il contenuto</span>
                  <div className="text-xs text-gray-600">Usa "Editor guidato" (consigliato) oppure, se esperto, modifica il JSON.</div>
                </div>
                <div>
                  <span className="font-medium">3) Salva bozza</span>
                  <div className="text-xs text-gray-600">"Save Draft" salva su Firestore senza renderla pubblica.</div>
                </div>
                <div>
                  <span className="font-medium">4) Pubblica</span>
                  <div className="text-xs text-gray-600">"Pubblica" copia la bozza in "published" e la rende visibile a tutti.</div>
                </div>
              </div>
              <div className="mt-3 text-xs text-gray-600">
                Se vedi <span className="font-mono">Missing or insufficient permissions</span>: devi pubblicare le regole Firebase e il tuo utente deve avere
                <span className="font-mono"> role: superuser</span> nel documento <span className="font-mono">users/&lt;uid&gt;</span>.
              </div>
            </>
          ) : (
            <>
              <div className="font-semibold text-gray-900 flex items-center gap-2">
                <HelpCircle className="h-4 w-4" />
                Guida rapida - Modifica diretta
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                <div>
                  <span className="font-medium">✏️ Clicca sui testi</span>
                  <div className="text-xs text-gray-600">Clicca direttamente sui testi nella preview per modificarli. Cerca l'icona matita.</div>
                </div>
                <div>
                  <span className="font-medium">🎨 Cambia stile</span>
                  <div className="text-xs text-gray-600">Clicca la matita per aprire il pannello font e colori.</div>
                </div>
                <div>
                  <span className="font-medium">🖼️ Cambia immagini</span>
                  <div className="text-xs text-gray-600">Clicca sulle immagini per sostituirle con le tue.</div>
                </div>
                <div>
                  <span className="font-medium">💾 Salva e Pubblica</span>
                  <div className="text-xs text-gray-600">"Save Draft" salva le modifiche. "Pubblica" le rende visibili a tutti.</div>
                </div>
              </div>
              <div className="mt-3 text-xs text-gray-600">
                <span className="font-medium">Suggerimento:</span> Usa i pulsanti in basso a sinistra per accedere alle opzioni avanzate (gestione pagine, impostazioni, JSON).
              </div>
            </>
          )}
        </div>

        {/* Barra azioni principale - sempre visibile */}
        <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span className="font-medium">Pagina:</span>
              <span className="font-mono bg-gray-100 px-2 py-1 rounded">{selectedSlug}</span>
              <span className="text-xs text-gray-500">({statusLabel})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => window.open(previewDraftUrl, '_blank')}
                type="button"
                className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Eye className="h-4 w-4" />
                Preview Draft
              </button>
              <button
                onClick={() => window.open(previewPublishedUrl, '_blank')}
                type="button"
                className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Eye className="h-4 w-4" />
                Preview Pubblicata
              </button>
              <button
                onClick={handleSaveDraft}
                disabled={saving || loadingPage || !!draftJsonError}
                type="button"
                className="inline-flex items-center gap-2 rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                Save Draft
              </button>
              <button
                onClick={handlePublish}
                disabled={publishing || loadingPage}
                type="button"
                className="inline-flex items-center gap-2 rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                Pubblica
              </button>
              <button
                onClick={() => setShowResetConfirm(true)}
                type="button"
                className="inline-flex items-center gap-2 rounded-md border border-orange-300 bg-orange-50 px-3 py-2 text-sm font-medium text-orange-700 hover:bg-orange-100"
                title="Ripristina la pagina alle impostazioni originali"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Pannello Slug - nascosto di default */}
        {showSlugPanel && (
          <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900">Gestione Pagine</h3>
              <button
                onClick={() => setShowSlugPanel(false)}
                type="button"
                className="p-1 rounded hover:bg-gray-100"
                title="Chiudi"
              >
                <X className="h-4 w-4 text-gray-500" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Pagina (slug)</label>
                <select
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  style={{ backgroundColor: '#ffffff', color: '#111827' }}
                >
                  {!pages.some((p) => p.slug === selectedSlug) && <option value={selectedSlug}>{selectedSlug}</option>}
                  {pages.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.slug}
                    </option>
                  ))}
                </select>
                <div className="mt-1 text-xs text-gray-500">
                  Suggerimento: <span className="font-mono">home</span> = <span className="font-mono">/</span>.
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Nuovo slug (crea/apri)</label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    placeholder="es. home, ibiza, servizi"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <button
                    onClick={handleCreateOrSelect}
                    disabled={!newSlug.trim()}
                    type="button"
                    className="inline-flex items-center gap-2 rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-black disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    Apri
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal conferma reset */}
        {showResetConfirm && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/50" style={{ zIndex: 10000 }}>
            <div className="bg-white rounded-lg shadow-xl p-6 max-w-md mx-4" style={{ backgroundColor: '#ffffff' }}>
              <h3 className="text-lg font-semibold text-gray-900">Conferma Reset</h3>
              <p className="mt-2 text-sm text-gray-600">
                Sei sicuro di voler ripristinare la pagina alle impostazioni originali? Tutte le modifiche non salvate andranno perse.
              </p>
              <p className="mt-2 text-sm text-orange-600 font-medium">
                Questa azione resetterà tutti i contenuti personalizzati (testi, immagini, stili).
              </p>
              <div className="mt-4 flex justify-end gap-3">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  type="button"
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                  style={{ backgroundColor: '#f3f4f6', color: '#374151' }}
                >
                  Annulla
                </button>
                <button
                  onClick={handleResetToDefault}
                  type="button"
                  className="px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700"
                >
                  Conferma Reset
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-6">
          {/* Toggle buttons for panels */}
          <div className="fixed bottom-6 left-6 z-50 flex flex-col gap-2">
            <button
              onClick={() => setShowSlugPanel((prev) => !prev)}
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-lg hover:bg-blue-700"
              title={showSlugPanel ? 'Nascondi gestione pagine' : 'Mostra gestione pagine'}
            >
              <FileText className="h-4 w-4" />
              {showSlugPanel ? 'Nascondi Pagine' : 'Gestione Pagine'}
            </button>
            <button
              onClick={() => setShowLeftPanel((prev) => !prev)}
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white shadow-lg hover:bg-black"
              title={showLeftPanel ? 'Nascondi pannello' : 'Mostra pannello impostazioni'}
            >
              {showLeftPanel ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
              {showLeftPanel ? 'Nascondi' : 'Impostazioni'}
            </button>
            <button
              onClick={() => setShowJsonEditor((prev) => !prev)}
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-gray-700 px-4 py-2 text-sm font-medium text-white shadow-lg hover:bg-gray-800"
              title={showJsonEditor ? 'Nascondi JSON' : 'Mostra editor JSON'}
            >
              <Code className="h-4 w-4" />
              {showJsonEditor ? 'Nascondi JSON' : 'Editor JSON'}
            </button>
          </div>

          {/* Left Panel - Hidden by default */}
          {showLeftPanel && (
          <div className="w-80 flex-shrink-0">
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-gray-900">Metadati</h2>
                <button
                  onClick={() => setShowLeftPanel(false)}
                  type="button"
                  className="p-1 rounded hover:bg-gray-100"
                  title="Chiudi pannello"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">Titolo</label>
                <input
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  style={{ backgroundColor: '#ffffff', color: '#111827' }}
                />
              </div>

              <div className="mt-4 space-y-1 text-xs text-gray-500">
                <div>Firestore: landingPages/{selectedSlug}</div>
                <div>Draft: {pageDoc?.draft ? 'SI' : 'NO'}</div>
                <div>Published: {pageDoc?.published ? 'SI' : 'NO'}</div>
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
              <h2 className="text-sm font-semibold text-gray-900">Editor guidato (consigliato)</h2>
              <p className="mt-1 text-xs text-gray-500">
                Questi campi aggiornano automaticamente la bozza. Puoi sempre usare “Preview Draft” per vedere il risultato.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4">
                <div className="rounded-md border border-gray-200 bg-white px-3 py-2">
                  <label className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Maintenance Mode</span>
                    <input
                      type="checkbox"
                      checked={Boolean(draft.maintenanceMode)}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        updateDraft((prev) => ({
                          ...prev,
                          maintenanceMode: enabled,
                        }));
                      }}
                      className="h-4 w-4"
                    />
                  </label>
                  <div className="mt-1 text-xs text-gray-500">
                    Quando attivo, la landing mostra solo la Hero con un messaggio di manutenzione e nasconde tutte le altre sezioni.
                  </div>
                </div>

                <div className="rounded-md border border-gray-200 bg-white px-3 py-2">
                  <div className="text-sm font-semibold text-gray-900">Tema globale</div>
                  <div className="mt-1 text-xs text-gray-500">
                    Font, palette colori e background della pagina (applicati via CSS variables).
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Font</label>
                      <select
                        value={draft.theme?.font || 'inter'}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            theme: { ...(prev.theme || {}), font: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        style={{ backgroundColor: '#ffffff', color: '#111827' }}
                      >
                        <option value="inter">Inter (default)</option>
                        <option value="system">System</option>
                        <option value="poppins">Poppins</option>
                        <option value="montserrat">Montserrat</option>
                        <option value="playfair">Playfair Display</option>
                        <option value="serif">Serif</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Palette colori</label>
                      <select
                        value={draft.theme?.palette || 'default'}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            theme: { ...(prev.theme || {}), palette: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        style={{ backgroundColor: '#ffffff', color: '#111827' }}
                      >
                        <option value="default">Default</option>
                        <option value="ocean">Ocean</option>
                        <option value="sunset">Sunset</option>
                        <option value="forest">Forest</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Background pagina</label>
                      <select
                        value={draft.theme?.pageBackground || 'default'}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            theme: { ...(prev.theme || {}), pageBackground: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        style={{ backgroundColor: '#ffffff', color: '#111827' }}
                      >
                        <option value="default">Default (da CSS)</option>
                        <option value="light">Light</option>
                        <option value="cream">Cream</option>
                        <option value="white">White</option>
                        <option value="dark">Dark</option>
                        <option value="gradient">Gradient</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Logo - testo</label>
                  <input
                    value={draft.assets?.logoText || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        assets: { ...(prev.assets || {}), logoText: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Compare in alto a sinistra nella navbar.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Logo - immagine (carica da PC)</label>
                  <div className="mt-1">
                    <ImageUpload
                      currentImage={draft.assets?.logoImageUrl || ''}
                      onImageUploaded={(url) =>
                        updateDraft((prev) => ({
                          ...prev,
                          assets: { ...(prev.assets || {}), logoImageUrl: url },
                        }))
                      }
                      folder={`landingPages/${selectedSlug}/logo`}
                    />
                  </div>
                  <div className="mt-1 text-xs text-gray-500">Se rimuovi l’immagine, verrà usata l’icona di default.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Navbar - background (carica da PC)</label>
                  <div className="mt-1">
                    <ImageUpload
                      currentImage={draft.assets?.navbarBackground || ''}
                      onImageUploaded={(url) =>
                        updateDraft((prev) => ({
                          ...prev,
                          assets: { ...(prev.assets || {}), navbarBackground: url },
                        }))
                      }
                      folder={`landingPages/${selectedSlug}/navbar`}
                    />
                  </div>
                  <div className="mt-1 text-xs text-gray-500">Immagine di sfondo della barra superiore.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Bottone “Go to store” - URL</label>
                  <input
                    value={draft.links?.storeUrl || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        links: { ...(prev.links || {}), storeUrl: e.target.value },
                      }))
                    }
                    placeholder="es. /welcome oppure https://..."
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Interno se inizia con “/”. Altrimenti apre un sito esterno.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Hero - immagini slideshow (carica da PC)</label>
                  <div className="mt-2 grid grid-cols-1 gap-3">
                    {([0, 1, 2] as const).map((index) => {
                      const current = Array.isArray(draft.assets?.heroSlides) ? draft.assets?.heroSlides?.[index] : '';
                      return (
                        <div key={index}>
                          <div className="mb-1 text-xs text-gray-500">Slide {index + 1}</div>
                          <ImageUpload
                            currentImage={current || ''}
                            onImageUploaded={(url) =>
                              updateDraft((prev) => {
                                const prevSlides = Array.isArray(prev.assets?.heroSlides)
                                  ? [...(prev.assets?.heroSlides || [])]
                                  : [];
                                while (prevSlides.length < 3) prevSlides.push('');
                                prevSlides[index] = url;
                                return {
                                  ...prev,
                                  assets: { ...(prev.assets || {}), heroSlides: prevSlides },
                                };
                              })
                            }
                            folder={`landingPages/${selectedSlug}/hero`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-1 text-xs text-gray-500">Sono le immagini che scorrono in background nella prima sezione.</div>
                </div>

                <div className="pt-2">
                  <div className="text-sm font-semibold text-gray-900">Contatti</div>
                  <div className="mt-1 text-xs text-gray-500">
                    Questi dati compaiono nella sezione “Contact” e nei bottoni WhatsApp/Telefono.
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Telefono (testo)</label>
                  <input
                    value={draft.contact?.phoneDisplay || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), phoneDisplay: e.target.value },
                      }))
                    }
                    placeholder="es. +34 663 095 555"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">È il numero mostrato all’utente.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Telefono (link)</label>
                  <input
                    value={draft.contact?.phoneHref || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), phoneHref: e.target.value },
                      }))
                    }
                    placeholder="es. tel:+34663095555"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Serve per aprire direttamente la chiamata su mobile.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">WhatsApp (numero senza +)</label>
                  <input
                    value={draft.contact?.whatsappNumber || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), whatsappNumber: e.target.value },
                      }))
                    }
                    placeholder="es. 34663095555"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Usato per il bottone WhatsApp nella sezione contatti e per “Work with us”.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">WhatsApp in footer (opzionale)</label>
                  <input
                    value={draft.contact?.footerWhatsappNumber || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), footerWhatsappNumber: e.target.value },
                      }))
                    }
                    placeholder="es. 34684114403"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Se vuoto, verrà usato il numero WhatsApp principale.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Email (testo)</label>
                  <input
                    value={draft.contact?.emailDisplay || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), emailDisplay: e.target.value },
                      }))
                    }
                    placeholder="es. info@ibiza.com"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Testo che si vede nella card Email.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Email (link)</label>
                  <input
                    value={draft.contact?.emailHref || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), emailHref: e.target.value },
                      }))
                    }
                    placeholder="es. mailto:info@ibiza.com"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Se vuoi che sia cliccabile su desktop/mobile.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Indirizzo (riga principale)</label>
                  <input
                    value={draft.contact?.addressDetail || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), addressDetail: e.target.value },
                      }))
                    }
                    placeholder="es. Ibiza, Balearic Islands"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Compare sotto “Address”.</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Paese (riga secondaria)</label>
                  <input
                    value={draft.contact?.countryText || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        contact: { ...(prev.contact || {}), countryText: e.target.value },
                      }))
                    }
                    placeholder="es. Spain"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Compare come seconda riga sotto l’indirizzo.</div>
                </div>

                <div className="pt-2">
                  <div className="text-sm font-semibold text-gray-900">Social</div>
                  <div className="mt-1 text-xs text-gray-500">Link usati nel footer. Inserisci URL completi (https://...).</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Facebook URL</label>
                  <input
                    value={draft.links?.socialLinks?.facebook || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        links: {
                          ...(prev.links || {}),
                          socialLinks: { ...(prev.links?.socialLinks || {}), facebook: e.target.value },
                        },
                      }))
                    }
                    placeholder="https://facebook.com/tuapagina"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Instagram URL</label>
                  <input
                    value={draft.links?.socialLinks?.instagram || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        links: {
                          ...(prev.links || {}),
                          socialLinks: { ...(prev.links?.socialLinks || {}), instagram: e.target.value },
                        },
                      }))
                    }
                    placeholder="https://instagram.com/tuoprofilo"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">WhatsApp URL (opzionale)</label>
                  <input
                    value={draft.links?.socialLinks?.whatsapp || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        links: {
                          ...(prev.links || {}),
                          socialLinks: { ...(prev.links?.socialLinks || {}), whatsapp: e.target.value },
                        },
                      }))
                    }
                    placeholder="https://wa.me/34663095555"
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                    style={{ backgroundColor: '#ffffff', color: '#111827' }}
                  />
                  <div className="mt-1 text-xs text-gray-500">Se vuoto, il footer userà il numero WhatsApp configurato sopra.</div>
                </div>

                <div className="pt-2">
                  <div className="text-sm font-semibold text-gray-900">Sezioni visibili</div>
                  <div className="mt-1 text-xs text-gray-500">
                    Spegni una sezione se vuoi nasconderla dalla landing pubblica (utile per semplificare la pagina).
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      { key: 'hero', label: 'Hero (prima sezione)' },
                      { key: 'features', label: 'Features (servizi)' },
                      { key: 'howItWorks', label: 'How It Works' },
                      { key: 'workWithUs', label: 'Work With Us' },
                      { key: 'showcase', label: 'Showcase (eventi)' },
                      { key: 'about', label: 'About' },
                      { key: 'cta', label: 'CTA (call to action)' },
                      { key: 'contact', label: 'Contact' },
                      { key: 'footer', label: 'Footer' },
                    ] as Array<{ key: string; label: string }>
                  ).map((item) => {
                    const enabled = (draft.sections as any)?.[item.key] !== false;
                    return (
                      <label key={item.key} className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2">
                        <span className="text-sm text-gray-700">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={(e) => {
                            const nextEnabled = e.target.checked;
                            updateDraft((prev) => ({
                              ...prev,
                              sections: { ...(prev.sections || {}), [item.key]: nextEnabled },
                            }));
                          }}
                          className="h-4 w-4"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Main Preview Area - Expands when left panel is hidden */}
          <div className="flex-1 flex flex-col gap-6 min-w-0">
            <div className="rounded-lg border border-gray-200 bg-white p-2 sm:p-4 w-full max-w-full overflow-hidden">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Preview live (bozza)</h2>
                <p className="mt-1 text-xs text-gray-500">
                  Modifica direttamente i testi cliccando sulla matita. Usa i pulsanti in basso a sinistra per accedere alle impostazioni avanzate.
                </p>
              </div>

              <div className="mt-3 overflow-hidden rounded-md border border-gray-200 w-full">
                <div className="h-[800px] overflow-y-auto overflow-x-hidden bg-white w-full">
                  <LandingPage slugOverride={selectedSlug} contentOverride={draft} editorMode={true} onContentChange={updateDraft} />
                </div>
              </div>
            </div>

            {/* JSON Editor - Hidden by default */}
            {showJsonEditor && (
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Avanzato: Draft JSON</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Per utenti esperti. Se modifichi qui, cambia tutta la configurazione della landing.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setDraftJson(JSON.stringify(draft, null, 2));
                      setDraftJsonError(null);
                    }}
                    type="button"
                    className="text-sm font-medium text-gray-600 hover:text-gray-900"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => setShowJsonEditor(false)}
                    type="button"
                    className="p-1 rounded hover:bg-gray-100"
                    title="Chiudi editor JSON"
                  >
                    <X className="h-4 w-4 text-gray-500" />
                  </button>
                </div>
              </div>

              <textarea
                value={draftJson}
                onChange={(e) => handleDraftJsonChange(e.target.value)}
                rows={22}
                spellCheck={false}
                className="mt-3 w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-xs"
                style={{ backgroundColor: '#ffffff', color: '#111827' }}
              />

              {draftJsonError && <div className="mt-2 text-sm text-red-600">{draftJsonError}</div>}
            </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
