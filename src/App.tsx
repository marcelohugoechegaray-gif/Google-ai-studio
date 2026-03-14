import React, { useState, useEffect } from 'react';
import { cn } from './lib/utils';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Tag, 
  Users, 
  Zap, 
  MessageSquare,
  Mic,
  Plus,
  Trash2,
  Copy,
  ExternalLink,
  ChevronRight,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { View, Shortage, Supplier, SupplierItem, Recommendation, DraftItem } from './types';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { Card } from './components/Card';
import { Badge } from './components/Badge';
import { Modal } from './components/Modal';
import { supabase } from './lib/supabase';
import { geminiService } from './services/gemini';
import * as XLSX from 'xlsx';
import { useDropzone } from 'react-dropzone';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('shortages');
  const [isProcessing, setIsProcessing] = useState(false);
  const [shortages, setShortages] = useState<Shortage[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierItems, setSupplierItems] = useState<(SupplierItem & { supplier_name: string })[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [optimizationError, setOptimizationError] = useState<string | null>(null);

  // Modals
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [draftSource, setDraftSource] = useState<'shortages' | 'prices'>('shortages');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);

  const [showMigrationBanner, setShowMigrationBanner] = useState(false);

  // Fetch data
  useEffect(() => {
    fetchShortages();
    fetchSuppliers();
    fetchSupplierItems();
    checkMigration();
  }, []);

  const checkMigration = () => {
    const oldData = localStorage.getItem('smartorder_v1_data');
    if (oldData) setShowMigrationBanner(true);
  };

  const handleMigrate = async () => {
    const oldData = JSON.parse(localStorage.getItem('smartorder_v1_data') || '{}');
    // Simple migration logic
    if (oldData.shortages) {
      await supabase.from('shortages').insert(oldData.shortages);
    }
    localStorage.removeItem('smartorder_v1_data');
    setShowMigrationBanner(false);
    fetchShortages();
  };

  const fetchShortages = async () => {
    const { data } = await supabase.from('shortages').select('*').order('created_at', { ascending: false });
    if (data) setShortages(data);
  };

  const fetchSuppliers = async () => {
    const { data } = await supabase.from('suppliers').select('*').order('name');
    if (data) setSuppliers(data);
  };

  const fetchSupplierItems = async () => {
    const { data } = await supabase.from('supplier_items').select('*, suppliers(name)');
    if (data) {
      const formatted = data.map(item => ({
        ...item,
        supplier_name: (item.suppliers as any).name
      }));
      setSupplierItems(formatted);
    }
  };

  const handleAddShortage = async (name: string, quantity: number) => {
    const { error } = await supabase.from('shortages').insert([{ name, quantity }]);
    if (error) {
      alert(`Error al guardar: ${error.message}`);
    } else {
      fetchShortages();
    }
  };

  const handleDeleteShortage = async (id: string) => {
    const { error } = await supabase.from('shortages').delete().eq('id', id);
    if (!error) fetchShortages();
  };

  const handleOptimize = async () => {
    setOptimizationError(null);
    if (shortages.length === 0) {
      setOptimizationError("No hay faltantes cargados.");
      setCurrentView('optimization');
      return;
    }
    if (supplierItems.length === 0) {
      setOptimizationError("No hay catálogos de proveedores cargados. Agregá items en la sección Proveedores.");
      setCurrentView('optimization');
      return;
    }
    setIsProcessing(true);
    try {
      const recs = await geminiService.analyzeAndMatch(shortages, supplierItems);
      setRecommendations(recs);
      if (recs.length === 0) {
        setOptimizationError("La IA no encontró coincidencias entre los faltantes y los catálogos. Revisá la consola para más detalles.");
      }
      setCurrentView('optimization');
    } catch (error: any) {
      console.error(error);
      setOptimizationError(error?.message || "Error al conectar con la IA. Revisá tu API key de Gemini.");
      setCurrentView('optimization');
    } finally {
      setIsProcessing(false);
    }
  };

  const navItems = [
    { id: 'shortages', label: 'Faltantes', icon: ShoppingCart },
    { id: 'prices', label: 'Cargar Precios', icon: Tag },
    { id: 'suppliers', label: 'Proveedores', icon: Users },
    { id: 'optimization', label: 'Optimización', icon: Zap },
    { id: 'orders', label: 'Pedidos', icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen flex bg-bg">
      {/* Sidebar */}
      <aside className="w-[240px] bg-[#0F172A] text-white flex flex-col shrink-0">
        <div className="h-14 flex items-center px-6 border-b border-white/10">
          <span className="font-bold text-lg tracking-tight">SmartOrder AI</span>
        </div>
        <nav className="flex-1 py-6">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id as View)}
              className={cn(
                "w-full flex items-center gap-3 px-6 py-3 text-[13px] font-medium transition-colors relative",
                currentView === item.id 
                  ? "text-white bg-white/5" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )}
            >
              {currentView === item.id && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent" />
              )}
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-14 bg-white border-b border-border flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <span>Dashboard</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-text-primary font-medium capitalize">{currentView}</span>
          </div>
          {isProcessing && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />
              <span className="text-[11px] font-medium text-text-muted uppercase tracking-wider">Procesando con IA...</span>
            </div>
          )}
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto">
          {showMigrationBanner && (
            <div className="bg-warning/10 border-b border-warning/20 px-12 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3 text-warning">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-medium">Se detectaron datos de la versión anterior. ¿Querés migrarlos a la nube?</span>
              </div>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowMigrationBanner(false)}>Ignorar</Button>
                <Button variant="primary" size="sm" className="bg-warning hover:bg-amber-700" onClick={handleMigrate}>Migrar mis datos</Button>
              </div>
            </div>
          )}
          <div className="max-w-[960px] mx-auto py-10 px-12">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentView}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {currentView === 'shortages' && (
                  <ShortagesView 
                    shortages={shortages} 
                    onAdd={handleAddShortage} 
                    onDelete={handleDeleteShortage}
                    onProcessText={async (text) => {
                      setIsProcessing(true);
                      const items = await geminiService.parseShortagesFromText(text);
                      setDraftItems(items);
                      setDraftSource('shortages');
                      setIsDraftModalOpen(true);
                      setIsProcessing(false);
                    }}
                    onProcessAudio={async (base64) => {
                      setIsProcessing(true);
                      const items = await geminiService.transcribeShortages(base64);
                      setDraftItems(items);
                      setDraftSource('shortages');
                      setIsDraftModalOpen(true);
                      setIsProcessing(false);
                    }}
                  />
                )}
                {currentView === 'prices' && (
                  <PricesView
                    suppliers={suppliers}
                    onSupplierCreated={fetchSuppliers}
                    onProcessText={async (text, supplierId) => {
                      setIsProcessing(true);
                      const supplier = suppliers.find(s => s.id === supplierId);
                      const items = await geminiService.parsePriceListFromText(text, supplier?.name || '');
                      setDraftItems(items);
                      setDraftSource('prices');
                      setSelectedSupplierId(supplierId);
                      setIsDraftModalOpen(true);
                      setIsProcessing(false);
                    }}
                    onProcessMedia={async (base64, mimeType, supplierId) => {
                      setIsProcessing(true);
                      const items = await geminiService.extractCatalogFromMedia(base64, mimeType);
                      setDraftItems(items);
                      setDraftSource('prices');
                      setSelectedSupplierId(supplierId);
                      setIsDraftModalOpen(true);
                      setIsProcessing(false);
                    }}
                  />
                )}
                {currentView === 'suppliers' && (
                  <SuppliersView 
                    suppliers={suppliers} 
                    items={supplierItems}
                    onDeleteSupplier={async (id) => {
                      await supabase.from('suppliers').delete().eq('id', id);
                      fetchSuppliers();
                      fetchSupplierItems();
                    }}
                    onDeleteItem={async (id) => {
                      await supabase.from('supplier_items').delete().eq('id', id);
                      fetchSupplierItems();
                    }}
                  />
                )}
                {currentView === 'optimization' && (
                  <OptimizationView
                    recommendations={recommendations}
                    error={optimizationError}
                    onToggle={(id) => {
                      setRecommendations(prev => prev.map(r => r.shortageId === id ? { ...r, selected: !r.selected } : r));
                    }}
                    onOptimize={handleOptimize}
                  />
                )}
                {currentView === 'orders' && (
                  <OrdersView recommendations={recommendations.filter(r => r.selected)} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Draft Modal */}
      <Modal
        isOpen={isDraftModalOpen}
        onClose={() => setIsDraftModalOpen(false)}
        title="Borrador IA"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsDraftModalOpen(false)}>Descartar</Button>
            <Button onClick={async () => {
              if (draftSource === 'shortages') {
                const { error } = await supabase.from('shortages').insert(draftItems.map(item => ({ name: item.name, quantity: item.quantity || 1 })));
                if (error) { alert(`Error al guardar: ${error.message}`); return; }
                fetchShortages();
              } else if (draftSource === 'prices' && selectedSupplierId) {
                const { error } = await supabase.from('supplier_items').insert(draftItems.map(item => ({
                  supplier_id: selectedSupplierId,
                  name: item.name,
                  price: item.price || 0,
                  unit: item.unit
                })));
                if (error) { alert(`Error al guardar: ${error.message}`); return; }
                fetchSupplierItems();
              }
              setIsDraftModalOpen(false);
            }}>Confirmar y guardar</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Badge variant="warning">Revisión requerida</Badge>
          <table className="w-full text-sm">
            <thead className="text-text-muted text-[11px] uppercase tracking-wider border-b border-border">
              <tr>
                <th className="text-left py-2">Producto</th>
                <th className="text-right py-2">{draftSource === 'shortages' ? 'Cantidad' : 'Precio'}</th>
                <th className="w-10"></th>
              </tr>
            </thead>
            <tbody>
              {draftItems.map((item, idx) => (
                <tr key={idx} className="border-b border-slate-50">
                  <td className="py-3">
                    <input 
                      className="w-full bg-transparent focus:outline-none" 
                      value={item.name} 
                      onChange={(e) => {
                        const newItems = [...draftItems];
                        newItems[idx].name = e.target.value;
                        setDraftItems(newItems);
                      }}
                    />
                  </td>
                  <td className="py-3 text-right">
                    <input 
                      type="number"
                      className="w-20 bg-transparent text-right focus:outline-none" 
                      value={draftSource === 'shortages' ? item.quantity : item.price} 
                      onChange={(e) => {
                        const newItems = [...draftItems];
                        if (draftSource === 'shortages') {
                          newItems[idx].quantity = Number(e.target.value);
                        } else {
                          newItems[idx].price = Number(e.target.value);
                        }
                        setDraftItems(newItems);
                      }}
                    />
                  </td>
                  <td className="py-3 text-right">
                    <button onClick={() => setDraftItems(prev => prev.filter((_, i) => i !== idx))} className="text-danger opacity-50 hover:opacity-100">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}

// --- Sub-Views ---

function ShortagesView({ shortages, onAdd, onDelete, onProcessText, onProcessAudio }: any) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop: () => {} }); // Not used here but for consistency

  // Handle clipboard paste
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      const items = event.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          // Shortages usually don't come as images in the PRD, but we can handle it if needed
          // For now, let's focus on text for shortages
        } else if (items[i].type === 'text/plain') {
          items[i].getAsString((text) => {
            if (text.length > 5) { // Avoid accidental small pastes
              onProcessText(text);
            }
          });
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onProcessText]);

  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: 'audio/wav' });
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        onProcessAudio(base64);
      };
    };
    recorder.start();
    setMediaRecorder(recorder);
    setIsRecording(true);
  };

  const stopRecording = () => {
    mediaRecorder?.stop();
    setIsRecording(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Faltantes</h2>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setIsPasteModalOpen(true)}>
            <Copy className="w-4 h-4 mr-2" />
            Pegar lista
          </Button>
          <Button onClick={() => {
            if (name) {
              onAdd(name, quantity);
              setName('');
              setQuantity(1);
            }
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar manual
          </Button>
        </div>
      </div>

      <Modal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        title="Pegar lista de WhatsApp"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsPasteModalOpen(false)}>Cancelar</Button>
            <Button onClick={() => {
              if (pasteText) {
                onProcessText(pasteText);
                setPasteText('');
                setIsPasteModalOpen(false);
              }
            }}>Procesar con IA</Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">Copiá y pegá el texto desordenado de WhatsApp. La IA se encargará de extraer los productos y cantidades.</p>
          <textarea
            className="w-full h-48 bg-slate-50 border border-border rounded-lg p-4 font-sans text-sm text-text-primary focus:outline-none focus:border-accent focus:ring-3 focus:ring-accent/10 transition-all"
            placeholder="Ej: 10 cajas de tomate, 5 bolsas de harina, 2 de aceite..."
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
          />
        </div>
      </Modal>

      <Card className="flex gap-4 items-end">
        <div className="flex-1 space-y-2">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">Producto</label>
          <Input placeholder="Ej: Tomates perita" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="w-24 space-y-2">
          <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">Cant.</label>
          <Input type="number" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
        </div>
      </Card>

      {shortages.length === 0 ? (
        <div className="py-20 flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-text-primary">Aún no hay faltantes registrados</h3>
            <p className="text-sm text-text-muted">Dictá o pegá tu lista para comenzar.</p>
          </div>
        </div>
      ) : (
        <Card className="p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-text-muted text-[11px] uppercase tracking-wider">
              <tr>
                <th className="text-left px-6 py-3 font-semibold">Producto</th>
                <th className="text-right px-6 py-3 font-semibold">Cantidad</th>
                <th className="w-16 px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shortages.map((s: Shortage) => (
                <tr key={s.id} className="group hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{s.name}</td>
                  <td className="px-6 py-4 text-right text-text-secondary">{s.quantity}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => onDelete(s.id)}
                      className="text-danger opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Voice Button */}
      <div className="fixed bottom-12 right-12 flex flex-col items-center gap-4">
        {isRecording && (
          <div className="absolute -top-12 bg-danger text-white text-[10px] font-bold px-2 py-1 rounded uppercase tracking-widest animate-pulse">
            Grabando...
          </div>
        )}
        <button
          onClick={isRecording ? stopRecording : startRecording}
          className={cn(
            "w-[72px] h-[72px] rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 relative",
            isRecording ? "bg-danger" : "bg-accent"
          )}
        >
          {isRecording && (
            <div className="absolute inset-0 rounded-full bg-danger animate-pulse-ring" />
          )}
          <Mic className="w-8 h-8 text-white relative z-10" />
        </button>
      </div>
    </div>
  );
}

function PricesView({ suppliers, onProcessText, onProcessMedia, onSupplierCreated }: any) {
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [newSupplier, setNewSupplier] = useState({ name: '', phone: '', website: '', instagram: '', contact_person: '' });
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isImagePasteModalOpen, setIsImagePasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const onDrop = async (acceptedFiles: File[]) => {
    if (!selectedSupplier) return alert('Seleccioná un proveedor primero');
    const file = acceptedFiles[0];
    const reader = new FileReader();
    
    if (file.type.includes('image')) {
      reader.readAsDataURL(file);
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        onProcessMedia(base64, file.type, selectedSupplier);
      };
    } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      reader.readAsArrayBuffer(file);
      reader.onload = (e) => {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const csv = XLSX.utils.sheet_to_csv(sheet);
        onProcessText(csv, selectedSupplier);
      };
    } else {
      reader.readAsText(file);
      reader.onload = () => {
        onProcessText(reader.result as string, selectedSupplier);
      };
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  // Handle clipboard paste
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (!selectedSupplier) return;
      
      const items = event.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = () => {
              const base64 = (reader.result as string).split(',')[1];
              onProcessMedia(base64, blob.type, selectedSupplier);
              setIsImagePasteModalOpen(false);
            };
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [selectedSupplier, onProcessMedia]);

  const handleAddSupplier = async () => {
    if (!newSupplier.name) return;
    const { data, error } = await supabase.from('suppliers').insert([newSupplier]).select();
    if (!error && data) {
      await onSupplierCreated();
      setSelectedSupplier(data[0].id);
      setShowSupplierModal(false);
      setNewSupplier({ name: '', phone: '', website: '', instagram: '', contact_person: '' });
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold tracking-tight">Cargar Precios</h2>
      
      <div className="grid grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-text-primary">1. Seleccionar Proveedor</h3>
          <div className="space-y-3">
            <select 
              className="w-full bg-surface border border-border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-accent"
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
            >
              <option value="">Elegir proveedor...</option>
              {suppliers.map((s: Supplier) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <Button variant="secondary" className="w-full" onClick={() => setShowSupplierModal(true)}>+ Nuevo proveedor</Button>
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-text-primary">2. Método WhatsApp</h3>
          <p className="text-xs text-text-muted">Pegá el texto o imagen que te mandó el proveedor.</p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => {
              if (!selectedSupplier) return alert('Seleccioná un proveedor');
              setIsPasteModalOpen(true);
            }}>Pegar Texto</Button>
            <Button variant="secondary" className="flex-1" onClick={() => {
              if (!selectedSupplier) return alert('Seleccioná un proveedor');
              setIsImagePasteModalOpen(true);
            }}>Pegar Imagen</Button>
          </div>
        </Card>
      </div>

      <Modal
        isOpen={showSupplierModal}
        onClose={() => setShowSupplierModal(false)}
        title="Nuevo Proveedor"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowSupplierModal(false)}>Cancelar</Button>
            <Button onClick={handleAddSupplier} disabled={!newSupplier.name}>Guardar</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Nombre *</label>
            <Input placeholder="Nombre del proveedor" value={newSupplier.name} onChange={(e) => setNewSupplier(s => ({ ...s, name: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Teléfono</label>
            <Input placeholder="Ej: +54 9 11 1234-5678" value={newSupplier.phone} onChange={(e) => setNewSupplier(s => ({ ...s, phone: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Página web</label>
            <Input placeholder="Ej: www.proveedor.com" value={newSupplier.website} onChange={(e) => setNewSupplier(s => ({ ...s, website: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Instagram</label>
            <Input placeholder="Ej: @proveedor" value={newSupplier.instagram} onChange={(e) => setNewSupplier(s => ({ ...s, instagram: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Persona de contacto</label>
            <Input placeholder="Ej: Juan García" value={newSupplier.contact_person} onChange={(e) => setNewSupplier(s => ({ ...s, contact_person: e.target.value }))} />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        title="Pegar lista de precios"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsPasteModalOpen(false)}>Cancelar</Button>
            <Button onClick={() => {
              if (pasteText) {
                onProcessText(pasteText, selectedSupplier);
                setPasteText('');
                setIsPasteModalOpen(false);
              }
            }}>Procesar con IA</Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">Copiá y pegá la lista de precios que te envió el proveedor. La IA extraerá productos y precios.</p>
          <textarea
            className="w-full h-48 bg-slate-50 border border-border rounded-lg p-4 font-sans text-sm text-text-primary focus:outline-none focus:border-accent focus:ring-3 focus:ring-accent/10 transition-all"
            placeholder="Ej: Harina 0000 $1500, Aceite Girasol 900ml $2200..."
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        isOpen={isImagePasteModalOpen}
        onClose={() => setIsImagePasteModalOpen(false)}
        title="Pegar imagen de precios"
        footer={
          <Button variant="secondary" onClick={() => setIsImagePasteModalOpen(false)}>Cancelar</Button>
        }
      >
        <div className="space-y-6 py-4">
          <div className="text-center space-y-2">
            <p className="text-sm text-text-secondary">Copiá la imagen (o captura de pantalla) del proveedor y pegala aquí usando <kbd className="px-2 py-1 bg-slate-100 rounded border border-slate-200 text-xs font-mono">Ctrl+V</kbd> o <kbd className="px-2 py-1 bg-slate-100 rounded border border-slate-200 text-xs font-mono">Cmd+V</kbd>.</p>
          </div>
          <div className="aspect-video border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center bg-slate-50 text-slate-400">
            <Copy className="w-12 h-12 mb-3 opacity-20" />
            <p className="text-sm font-medium">Esperando imagen...</p>
          </div>
        </div>
      </Modal>

      <div 
        {...getRootProps()} 
        className={cn(
          "border-2 border-dashed rounded-[20px] p-12 flex flex-col items-center justify-center text-center transition-all cursor-pointer",
          isDragActive ? "border-accent bg-accent/5" : "border-border hover:border-slate-300 bg-white"
        )}
      >
        <input {...getInputProps()} />
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
          <Plus className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-semibold text-text-primary">Subir archivo de precios</h3>
        <p className="text-sm text-text-muted mt-1">Arrastrá un Excel, PDF, CSV o Imagen aquí.</p>
        <div className="mt-6 flex gap-2">
          <Badge>Excel</Badge>
          <Badge>PDF</Badge>
          <Badge>CSV</Badge>
          <Badge>JPG/PNG</Badge>
        </div>
      </div>
    </div>
  );
}

function SuppliersView({ suppliers, items, onDeleteSupplier, onDeleteItem }: any) {
  const [activeSupplierId, setActiveSupplierId] = useState<string | null>(null);

  const filteredItems = activeSupplierId 
    ? items.filter((i: any) => i.supplier_id === activeSupplierId)
    : items;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Proveedores</h2>
        <div className="flex gap-2 overflow-x-auto pb-2 max-w-md">
          <Button 
            variant={activeSupplierId === null ? 'primary' : 'secondary'} 
            size="sm"
            onClick={() => setActiveSupplierId(null)}
          >
            Todos
          </Button>
          {suppliers.map((s: Supplier) => (
            <div key={s.id} className="flex shrink-0">
              <Button 
                variant={activeSupplierId === s.id ? 'primary' : 'secondary'} 
                size="sm"
                onClick={() => setActiveSupplierId(s.id)}
                className="rounded-r-none border-r-0"
              >
                {s.name}
              </Button>
              <Button 
                variant="secondary" 
                size="sm" 
                className="rounded-l-none border-l-slate-200 px-2"
                onClick={() => onDeleteSupplier(s.id)}
              >
                <Trash2 className="w-3 h-3 text-danger" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="py-20 flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-text-primary">No hay ítems cargados</h3>
            <p className="text-sm text-text-muted">Cargá una lista de precios para ver el catálogo aquí.</p>
          </div>
        </div>
      ) : (
        <Card className="p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-text-muted text-[11px] uppercase tracking-wider">
              <tr>
                <th className="text-left px-6 py-3 font-semibold">Producto</th>
                <th className="text-left px-6 py-3 font-semibold">Proveedor</th>
                <th className="text-right px-6 py-3 font-semibold">Precio</th>
                <th className="w-16 px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item: any) => (
                <tr key={item.id} className="group hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{item.name}</td>
                  <td className="px-6 py-4">
                    <Badge>{item.supplier_name}</Badge>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-text-secondary">
                    ${item.price.toLocaleString()} {item.unit && `/ ${item.unit}`}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => onDeleteItem(item.id)}
                      className="text-danger opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function OptimizationView({ recommendations, onToggle, onOptimize, error }: any) {
  const totalBudget = recommendations
    .filter(r => r.selected)
    .reduce((acc, r) => acc + r.totalPrice, 0);

  const activeSuppliersCount = new Set(recommendations.filter(r => r.selected).map(r => r.matchedItem.supplier_id)).size;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Optimización IA</h2>
        <Button onClick={onOptimize}>
          <Zap className="w-4 h-4 mr-2" />
          Optimizar Ahora
        </Button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
          <span className="text-red-400 text-xl leading-none">⚠</span>
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="bg-accent rounded-2xl p-8 text-white flex items-center justify-between shadow-lg">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-widest opacity-70">Presupuesto Total</span>
            <div className="text-6xl font-bold font-mono">${totalBudget.toLocaleString()}</div>
          </div>
          <div className="bg-white/10 px-4 py-2 rounded-full text-sm font-medium">
            {activeSuppliersCount} proveedores activos
          </div>
        </div>
      )}

      {recommendations.length === 0 ? (
        <div className="py-20 flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-text-primary">Sin recomendaciones aún</h3>
            <p className="text-sm text-text-muted">Presioná Optimizar para que la IA analice tus faltantes.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations.map((r) => (
            <Card 
              key={r.shortageId} 
              className={cn(
                "flex items-center gap-6 p-4 transition-all",
                !r.selected && "opacity-50 grayscale-[0.3]"
              )}
            >
              <input 
                type="checkbox" 
                checked={r.selected} 
                onChange={() => onToggle(r.shortageId)}
                className="w-6 h-6 rounded border-border text-accent focus:ring-accent"
              />
              <div className="flex-1 grid grid-cols-3 gap-4 items-center">
                <div className="space-y-1">
                  <div className="font-semibold text-text-primary">{r.shortageName}</div>
                  <Badge variant="success">Mejor precio</Badge>
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-text-muted">Sugerido: {r.matchedItem.name}</div>
                  <div className="inline-flex bg-slate-100 px-2 py-1 rounded text-xs font-medium">
                    {r.requestedQuantity} x ${r.matchedItem.price}
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="flex items-center justify-end gap-1.5 text-xs text-text-secondary">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    {r.supplierName}
                  </div>
                  <div className="text-2xl font-bold text-text-primary font-mono">
                    ${r.totalPrice.toLocaleString()}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function OrdersView({ recommendations }: { recommendations: Recommendation[] }) {
  const groupedBySupplier = recommendations.reduce((acc, r) => {
    if (!acc[r.supplierName]) acc[r.supplierName] = [];
    acc[r.supplierName].push(r);
    return acc;
  }, {} as Record<string, Recommendation[]>);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, supplierName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(supplierName);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openWhatsApp = (text: string) => {
    window.open(`https://web.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold tracking-tight">Pedidos</h2>

      {recommendations.length === 0 ? (
        <div className="py-20 flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-text-primary">No hay pedidos generados</h3>
            <p className="text-sm text-text-muted">Confirmá tus recomendaciones en el módulo de Optimización.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedBySupplier).map(([supplierName, items]) => {
            const message = `Hola ${supplierName}, te paso el pedido:\n\n${items.map(i => `- ${i.requestedQuantity} x ${i.matchedItem.name}`).join('\n')}\n\nGracias!`;
            
            return (
              <Card key={supplierName} className="p-0 overflow-hidden">
                <div className="bg-[#0F172A] px-6 py-4 flex justify-between items-center">
                  <h3 className="text-white font-semibold">{supplierName}</h3>
                  <Badge variant="success">Listo para enviar</Badge>
                </div>
                <div className="p-6 space-y-4">
                  <textarea 
                    readOnly
                    className="w-full h-32 bg-slate-50 border border-border rounded-lg p-4 font-mono text-xs text-text-secondary focus:outline-none"
                    value={message}
                  />
                  <div className="flex gap-3">
                    <Button 
                      variant="secondary" 
                      className="flex-1"
                      onClick={() => handleCopy(message, supplierName)}
                    >
                      {copiedId === supplierName ? '¡Copiado!' : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          Copiar mensaje
                        </>
                      )}
                    </Button>
                    <Button 
                      variant="whatsapp" 
                      className="flex-1"
                      onClick={() => openWhatsApp(message)}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      WhatsApp Web
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
