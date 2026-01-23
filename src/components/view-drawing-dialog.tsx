'use client';

import { useState, useRef, MouseEvent, WheelEvent, useEffect } from 'react';
import Image from 'next/image';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ZoomIn, ZoomOut, RotateCcw, MessageSquare, Trash2, Save, MousePointer2, FileText } from 'lucide-react';
import type { Drawing, Annotation } from '@/lib/types';
import { useDrawingStore } from '@/store/drawing.store';
import { updateDrawing } from '@/domains/drawings/drawing.service';
import { Textarea } from './ui/textarea';

interface ViewDrawingDialogProps {
  children: React.ReactNode;
  drawing: Drawing;
}

export function ViewDrawingDialog({ children, drawing }: ViewDrawingDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPoint, setStartPoint] = useState({ x: 0, y: 0 });
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [mode, setMode] = useState<'pan' | 'annotate'>('pan');
  const [isSaving, setIsSaving] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { updateDrawing: updateDrawingInStore } = useDrawingStore();

  const isImage = drawing.fileName && !drawing.fileName.toLowerCase().endsWith('.pdf');


  useEffect(() => {
    if (isOpen) {
      setAnnotations(drawing.annotations || []);
      // Reset view on open
      setScale(1);
      setOffset({ x: 0, y: 0 });
      setMode('pan');
    }
  }, [isOpen, drawing.annotations]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (mode !== 'pan' || !isImage) return;
    e.preventDefault();
    setIsPanning(true);
    setStartPoint({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isPanning || !isImage) return;
    e.preventDefault();
    setOffset({
      x: e.clientX - startPoint.x,
      y: e.clientY - startPoint.y,
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!isImage) return;
    e.preventDefault();
    const scaleAmount = -e.deltaY * 0.01;
    setScale(prev => Math.min(Math.max(0.1, prev + scaleAmount), 5));
  };
  
  const handleContainerClick = (e: MouseEvent<HTMLDivElement>) => {
    if (mode !== 'annotate' || !containerRef.current || !isImage) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    
    const newAnnotation: Annotation = {
      id: Date.now().toString(36) + Math.random().toString(36).substring(2),
      x: x,
      y: y,
      text: 'Nova nota...',
    };
    
    setAnnotations(prev => [...prev, newAnnotation]);
    setMode('pan'); // Switch back to pan mode after adding a note
  };
  
  const updateAnnotationText = (id: string, text: string) => {
    setAnnotations(prev => prev.map(a => a.id === id ? { ...a, text } : a));
  };

  const deleteAnnotation = (id: string) => {
    setAnnotations(prev => prev.filter(a => a.id !== id));
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateDrawing(drawing.projectId, drawing.id, { annotations });
      updateDrawingInStore(drawing.projectId, { ...drawing, annotations });
      toast({ title: 'Anotações Salvas!', description: 'Suas notas foram salvas no desenho.' });
    } catch (error) {
      console.error('Failed to save annotations', error);
      toast({ variant: 'destructive', title: 'Erro ao Salvar', description: 'Não foi possível salvar as anotações.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Visualizador de Desenho: {drawing.name}</DialogTitle>
          <DialogDescription>
            Visualize, amplie e adicione notas. A funcionalidade de desenhar setas não está disponível no momento.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex items-center gap-2 border-b pb-2">
            <Button variant={mode === 'pan' ? 'secondary' : 'outline'} size="sm" onClick={() => setMode('pan')} disabled={!isImage}><MousePointer2 className="mr-2"/> Mover</Button>
            <Button variant={mode === 'annotate' ? 'secondary' : 'outline'} size="sm" onClick={() => setMode('annotate')} disabled={!isImage}><MessageSquare className="mr-2"/> Adicionar Nota</Button>
            <div className="ml-auto flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => setScale(s => Math.min(s * 1.2, 5))} disabled={!isImage}><ZoomIn/></Button>
                <Button variant="outline" size="icon" onClick={() => setScale(s => Math.max(s / 1.2, 0.1))} disabled={!isImage}><ZoomOut/></Button>
                <Button variant="outline" size="icon" onClick={() => { setScale(1); setOffset({x:0, y:0}); }} disabled={!isImage}><RotateCcw/></Button>
            </div>
        </div>

        <div
          ref={containerRef}
          className="relative w-full h-full bg-muted/20 overflow-hidden rounded-md border"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          onClick={handleContainerClick}
          style={{ cursor: !isImage ? 'not-allowed' : (mode === 'pan' ? (isPanning ? 'grabbing' : 'grab') : 'crosshair') }}
        >
          {isImage ? (
            <div style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transformOrigin: '0 0' }}>
              <Image
                src={drawing.url}
                alt={drawing.name}
                width={1920}
                height={1080}
                className="pointer-events-none bg-white max-w-none"
              />
              {annotations.map(note => (
                <div 
                  key={note.id}
                  className="absolute p-2 bg-background/90 border rounded-md shadow-lg flex flex-col gap-1"
                  style={{
                      left: `${note.x}px`,
                      top: `${note.y}px`,
                      transform: `translate(-50%, 0)`,
                      transformOrigin: 'center top',
                      cursor: 'default',
                  }}
                  onClick={(e) => e.stopPropagation()} // Prevent adding new notes when clicking on an existing one
                >
                  <Textarea 
                      className="w-48 h-24 text-xs resize-none bg-background"
                      value={note.text}
                      onChange={(e) => updateAnnotationText(note.id, e.target.value)}
                  />
                  <Button variant="destructive" size="sm" className="h-auto px-2 py-1 text-xs" onClick={() => deleteAnnotation(note.id)}>
                      <Trash2 className="h-3 w-3 mr-1" /> Deletar
                  </Button>
                </div>
              ))}
            </div>
          ) : (
             <div className="flex items-center justify-center w-full h-full">
                <div className="text-center text-muted-foreground">
                    <FileText className="mx-auto h-12 w-12" />
                    <p className="mt-4 font-semibold">Visualização não disponível para este tipo de arquivo</p>
                    <p className="text-sm">Arquivo: {drawing.fileName}</p>
                </div>
            </div>
          )}
        </div>
        
        <DialogFooter className="pt-4">
          <Button variant="outline" onClick={() => setIsOpen(false)}>Fechar</Button>
          <Button onClick={handleSave} disabled={isSaving || !isImage}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar Anotações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
