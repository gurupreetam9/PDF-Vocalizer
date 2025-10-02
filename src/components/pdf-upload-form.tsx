'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { FileUp, FileText } from 'lucide-react';
import { useState } from 'react';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const ACCEPTED_FILE_TYPES = ['application/pdf'];

const formSchema = z.object({
  pdf: z
    .any()
    .refine((files) => files?.length > 0, 'A PDF file is required.')
    .refine((files) => files?.[0]?.size <= MAX_FILE_SIZE, `Max file size is 20MB.`)
    .refine(
      (files) => ACCEPTED_FILE_TYPES.includes(files?.[0]?.type),
      '.pdf files are accepted.'
    ),
});

type PdfUploadFormProps = {
  onUpload: (file: File) => void;
};

export function PdfUploadForm({ onUpload }: PdfUploadFormProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    onUpload(data.pdf[0]);
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setFileSize((file.size / 1024 / 1024).toFixed(2) + ' MB');
    } else {
        setFileName(null);
        setFileSize(null);
    }
  };

  return (
    <Card className="w-full shadow-2xl">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              <FileUp className="h-16 w-16 text-primary" />
            </div>
            <CardTitle className="text-3xl font-headline">Upload Your PDF</CardTitle>
            <CardDescription>Drag & drop or click to select a file to be read aloud.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="pdf"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input 
                      type="file" 
                      accept=".pdf" 
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      onChange={(e) => {
                        field.onChange(e.target.files);
                        handleFileChange(e);
                      }} 
                      className="p-2 h-auto cursor-pointer file:cursor-pointer file:bg-primary file:text-primary-foreground file:hover:bg-primary/90 file:rounded-md file:border-0 file:px-4 file:py-2 file:mr-4"/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {fileName && (
              <div className="flex items-center p-3 border rounded-lg bg-muted/50">
                <FileText className="h-6 w-6 mr-4 text-muted-foreground" />
                <div className="flex-grow">
                  <p className="font-medium">{fileName}</p>
                  <p className="text-sm text-muted-foreground">{fileSize}</p>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full text-lg py-6 bg-accent hover:bg-accent/90" disabled={!form.formState.isValid}>
              Vocalize PDF
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
