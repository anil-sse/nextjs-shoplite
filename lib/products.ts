// ── Types ──────────────────────────────────────────────────────────────────
export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  tags: string[];
  brand?: string;
  thumbnail: string;
  images: string[];
}

export interface ProductsResponse {
  products: Product[];
  total: number;
  skip: number;
  limit: number;
}

export interface Category {
  slug: string;
  name: string;
}

// ── API ────────────────────────────────────────────────────────────────────
const API_BASE = "https://dummyjson.com";

/** dummyJSON returns categories as objects ({slug, name}) — normalise both shapes. */
function normaliseCategories(raw: unknown): Category[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((c) => {
      if (typeof c === "string") return { slug: c, name: c };
      if (c && typeof c === "object" && "slug" in c)
        return { slug: String((c as Category).slug), name: String((c as Category).name ?? (c as Category).slug) };
      return null;
    })
    .filter((c): c is Category => c !== null);
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`dummyJSON ${res.status} for ${url}`);
  return res.json() as Promise<T>;
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const raw = await fetchJson<unknown>(`${API_BASE}/products/categories`);
    const cats = normaliseCategories(raw);
    return cats.length ? cats : fallbackCategories();
  } catch {
    return fallbackCategories();
  }
}

export interface ProductQuery {
  search?: string;
  category?: string; // slug, or "" for all
  limit?: number;
  skip?: number;
}

/**
 * Server-side fetch. Search and category are applied via the API when
 * possible; when the API is down we filter the local fallback list instead.
 */
export async function fetchProducts({
  search = "",
  category = "",
  limit = 30,
  skip = 0,
}: ProductQuery = {}): Promise<ProductsResponse> {
  try {
    let url: string;
    if (search.trim()) {
      url = `${API_BASE}/products/search?q=${encodeURIComponent(search.trim())}&limit=${limit}&skip=${skip}`;
    } else if (category) {
      url = `${API_BASE}/products/category/${encodeURIComponent(category)}?limit=${limit}&skip=${skip}`;
    } else {
      url = `${API_BASE}/products?limit=${limit}&skip=${skip}`;
    }
    return await fetchJson<ProductsResponse>(url);
  } catch {
    // Offline fallback: filter the local list the same way the API would.
    let list = FALLBACK_PRODUCTS;
    if (category) list = list.filter((p) => p.category === category);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      );
    }
    return { products: list.slice(skip, skip + limit), total: list.length, skip, limit };
  }
}

export async function fetchProduct(id: string | number): Promise<Product | null> {
  try {
    return await fetchJson<Product>(`${API_BASE}/products/${id}`);
  } catch {
    return FALLBACK_PRODUCTS.find((p) => p.id === Number(id)) ?? null;
  }
}

/** Price after the product's percentage discount. */
export function discountedPrice(p: Product): number {
  return p.price * (1 - p.discountPercentage / 100);
}

// ── Local fallback (used only if dummyjson.com is unreachable) ─────────────
export function fallbackCategories(): Category[] {
  const slugs = [...new Set(FALLBACK_PRODUCTS.map((p) => p.category))];
  return slugs.map((slug) => ({ slug, name: slug[0].toUpperCase() + slug.slice(1) }));
}

export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 1,
    title: "Essence Mascara Lash Princess",
    description: "A popular mascara known for its volumizing and lengthening effects. Achieve dramatic lashes with this long-lasting and cruelty-free formula.",
    category: "beauty",
    price: 9.99,
    discountPercentage: 10.48,
    rating: 2.56,
    stock: 99,
    tags: ["beauty", "mascara"],
    brand: "Essence",
    thumbnail: "https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/1.webp"],
  },
  {
    id: 2,
    title: "Eyeshadow Palette with Mirror",
    description: "A versatile eyeshadow palette with a built-in mirror, offering a range of shades for day and night looks.",
    category: "beauty",
    price: 19.99,
    discountPercentage: 18.19,
    rating: 2.86,
    stock: 34,
    tags: ["beauty", "eyeshadow"],
    brand: "Glamour Beauty",
    thumbnail: "https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/1.webp"],
  },
  {
    id: 6,
    title: "Calvin Klein CK One",
    description: "CK One by Calvin Klein is a classic unisex fragrance, known for its fresh and clean scent.",
    category: "fragrances",
    price: 49.99,
    discountPercentage: 1.89,
    rating: 4.37,
    stock: 29,
    tags: ["fragrances", "perfumes"],
    brand: "Calvin Klein",
    thumbnail: "https://cdn.dummyjson.com/product-images/fragrances/calvin-klein-ck-one/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/fragrances/calvin-klein-ck-one/1.webp"],
  },
  {
    id: 11,
    title: "Annibale Colombo Bed",
    description: "A luxurious bed frame crafted from solid wood with elegant detailing and a comfortable, supportive design.",
    category: "furniture",
    price: 1899.99,
    discountPercentage: 8.57,
    rating: 4.77,
    stock: 88,
    tags: ["furniture", "bed"],
    brand: "Annibale Colombo",
    thumbnail: "https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-bed/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-bed/1.webp"],
  },
  {
    id: 16,
    title: "Apple",
    description: "Fresh and crisp apples, perfect for snacking or incorporating into various recipes.",
    category: "groceries",
    price: 1.99,
    discountPercentage: 12.62,
    rating: 4.19,
    stock: 8,
    tags: ["fruits"],
    thumbnail: "https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/groceries/apple/1.webp"],
  },
  {
    id: 21,
    title: "Cucumber",
    description: "Crisp and hydrating cucumbers, ideal for salads, snacks, and refreshing beverages.",
    category: "groceries",
    price: 1.49,
    discountPercentage: 16.02,
    rating: 4.32,
    stock: 84,
    tags: ["vegetables"],
    thumbnail: "https://cdn.dummyjson.com/product-images/groceries/cucumber/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/groceries/cucumber/1.webp"],
  },
  {
    id: 78,
    title: "Apple iPhone 13",
    description: "The iPhone 13 features a sleek design, powerful A15 Bionic chip and a stunning Super Retina XDR display.",
    category: "smartphones",
    price: 899.99,
    discountPercentage: 12.34,
    rating: 4.5,
    stock: 42,
    tags: ["smartphones", "apple"],
    brand: "Apple",
    thumbnail: "https://cdn.dummyjson.com/product-images/smartphones/apple-iphone-13/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/smartphones/apple-iphone-13/1.webp"],
  },
  {
    id: 96,
    title: "Apple MacBook Pro 14 Inch Space Grey",
    description: "The MacBook Pro 14-inch in Space Grey is a powerful and sleek laptop, featuring Apple's M1 Pro chip.",
    category: "laptops",
    price: 1999.99,
    discountPercentage: 9.56,
    rating: 4.86,
    stock: 12,
    tags: ["laptops", "apple"],
    brand: "Apple",
    thumbnail: "https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/thumbnail.webp",
    images: ["https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/1.webp"],
  },
];
