async function fetchProducts(filters = {}) {
    const sb = await initSupabase();

    let query = sb.from('products')
        .select(`
            *,
            categories(name, slug),
            product_images(image_url, is_primary, sort_order),
            product_variants(id, size, color_name, color_hex, stock)
        `)
        .eq('is_active', true);

    if (filters.category && filters.category !== 'Semua') {
        query = query.eq('categories.name', filters.category);
    }
    if (filters.search) {
        query = query.ilike('name', `%${filters.search}%`);
    }
    if (filters.flashSale) {
        query = query.eq('is_flash_sale', true);
    }

    switch (filters.sortBy) {
        case 'terbaru': query = query.order('is_new', { ascending: false }); break;
        case 'termurah': query = query.order('price', { ascending: true }); break;
        case 'rating': query = query.order('rating', { ascending: false }); break;
        default: query = query.order('sold_count', { ascending: false });
    }

    const { data, error } = await query;
    if (error) throw error;

    return data.map(p => {
        const images = (p.product_images || []).sort((a, b) => a.sort_order - b.sort_order);
        const variants = p.product_variants || [];
        const uniqueColors = [...new Map(
            variants.map(v => [v.color_name, { name: v.color_name, hex: v.color_hex }])
        ).values()];
        const uniqueSizes = [...new Set(variants.map(v => v.size))];
        const totalStock = variants.reduce((s, v) => s + v.stock, 0);

        return {
            id: p.id,
            name: p.name,
            slug: p.slug,
            category: p.categories?.name || 'Lainnya',
            price: Number(p.price),
            originalPrice: p.original_price ? Number(p.original_price) : null,
            rating: Number(p.rating),
            sold: p.sold_count,
            isNew: p.is_new,
            flashSale: p.is_flash_sale,
            stockSold: Math.max(1, Math.min(p.sold_count, 20)),
            stockTotal: Math.max(20, totalStock),
            image: images[0]?.image_url || '',
            description: p.description,
            sizes: uniqueSizes,
            colors: uniqueColors,
            variants
        };
    });
}