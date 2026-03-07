className="pt-4">
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={isLoading}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Registrar {type === 'in' ? 'Entrada' : 'Salida'}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
m>
                    )}
                />
                )}
                
                {type === 'in' && origen === 'Compra' && (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <FormField
                            control={control}
                            name="supplier"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Proveedor</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {suppliers.map(s => <SelectItem key={s.value} value={s.label}>{s.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={control}
                            name="numeroFactura"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nº Factura</FormLabel>
                                    <FormControl><Input {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                     </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={control}
                        name="quantity"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Cantidad</FormLabel>
                                <FormControl><Input type="number" min="1" max={type === 'out' ? selectedItem?.stock : undefined} {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    {type === 'in' && (
                        <FormField
                            control={control}
                            name="precioCompra"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Precio de Compra (Unitario)</FormLabel>
                                    <FormControl><Input type="number" min="0" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    )}
                </div>
                 <FormField
                    control={control}
                    name="observaciones"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Observaciones / Destino</FormLabel>
                            <FormControl><Textarea placeholder={type === 'in' ? 'Ej: Compra a proveedor X' : 'Ej: Entregado a Contabilidad'} {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <DialogFooter 