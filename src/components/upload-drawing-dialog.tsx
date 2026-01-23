'use client';

import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, FileUp } from 'lucide-react';
import { useDrawingStore } from '@/store/drawing.store';
import { addDrawing } from '@/domains/drawings/drawing.service';
import type { Project } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

const formSchema = z.object({
  name: z.string().min(1, 'O nome do desenho é obrigatório.'),
  file: z.instanceof(File).refine(file => file.size > 0, "É necessário selecionar um arquivo."),
});

type FormValues = z.infer<typeof formSchema>;

interface UploadDrawingDialogProps {
    children: React.ReactNode;
    project: Project;
}

const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export function UploadDrawingDialog({ children, project }: UploadDrawingDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const { addDrawing: addDrawingToStore } = useDrawingStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      file: new File([], ""),
    },
  });

  const onSubmit = async (data: FormValues) => {
    try {
        const fileDataUrl = await fileToDataUrl(data.file);
        const newDrawing = await addDrawing(project.id, fileDataUrl, data.file.name, data.name);
        addDrawingToStore(project.id, newDrawing);

        toast({
          title: 'Upload Concluído!',
          description: `O desenho "${data.name}" foi carregado com sucesso.`,
        });

        setIsOpen(false);
        form.reset();
    } catch (error) {
        console.error("Failed to upload drawing:", error);
        toast({
            variant: 'destructive',
            title: 'Erro no Upload',
            description: 'Não foi possível carregar o desenho. Tente novamente.',
        });
    }
  };

  const handleOpenChange = (open: boolean) => {
      setIsOpen(open);
      if (!open) {
          form.reset();
      }
  };

  const selectedFile = form.watch('file');

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Fazer Upload de Desenho</DialogTitle>
          <DialogDescription>
            Carregue um novo desenho técnico para o projeto <span className="font-semibold">{project.name}</span>.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome/Título do Desenho</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Diagrama do Vaso de Pressão" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
                control={form.control}
                name="file"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Arquivo do Desenho</FormLabel>
                    <FormControl>
                      <div>
                        <Input 
                            type="file" 
                            className="hidden" 
                            ref={(e) => {
                              field.ref(e);
                              fileInputRef.current = e;
                            }}
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    field.onChange(file);
                                }
                            }}
                            onBlur={field.onBlur}
                            name={field.name}
                         />
                        <Button 
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <FileUp className="mr-2 h-4 w-4" />
                            Selecionar Arquivo
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
            />

            {selectedFile && selectedFile.size > 0 && (
                <Alert>
                    <AlertTitle className="flex items-center gap-2">
                        <FileUp className="h-4 w-4" /> Arquivo Selecionado
                    </AlertTitle>
                    <AlertDescription>
                       {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                    </AlertDescription>
                </Alert>
            )}

            <DialogFooter className='pt-4'>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting || !selectedFile || selectedFile.size === 0}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Carregar e Salvar
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
