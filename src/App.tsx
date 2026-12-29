import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDownWideNarrow,
  ArrowRight,
  BadgeCheck,
  Box,
  Check,
  ChevronDown,
  ClipboardPaste,
  Copy,
  ExternalLink,
  Gem,
  Heart,
  House,
  LogIn,
  MessageSquareText,
  Menu,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  X,
  Wrench,
  Zap,
} from "lucide-react";
import { supabase, type Product, type ProductStatus } from "./lib/supabase";
import { createWhatsappCatalogMessage } from "./lib/whatsappMessage";

const categories = [
  "Pokémon Comuns",
  "Pokémon Shiny",
  "Held Items",
  "Mega Stones",
  "Houses",
  "Contas",
  "Decorações",
  "Pokéballs",
  "TMs",
  "Addons",
];
const whatsappNumber = "5511966219931";
const adminEmail = import.meta.env.VITE_ADMIN_EMAIL;
const icons = [
  Zap,
  Sparkles,
  PackageCheck,
  Gem,
  House,
  ShieldCheck,
  Star,
  Box,
  ArrowDownWideNarrow,
  Heart,
];
const artwork =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";
const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname.replace(/\/$/, "") || "/";
  const isHome = pathname === "/";
  const isCatalogPage = pathname === "/catalogo";
  const isCategoriesPage = pathname === "/categorias";
  const categorySlug = pathname.startsWith("/categorias/")
    ? pathname.slice("/categorias/".length)
    : "";
  const routeCategory = categories.find((item) => slugify(item) === categorySlug);
  const isCategoryPage = Boolean(routeCategory);
  const isProductPage = pathname.startsWith("/produto/");
  const routeProductId = isProductPage
    ? decodeURIComponent(pathname.slice("/produto/".length))
    : "";
  const isHowPage = pathname === "/como-comprar";
  const isContactPage = pathname === "/contato";
  const isAdminPage = pathname === "/admin";
  const isKnownPage =
    isHome ||
    isCatalogPage ||
    isCategoriesPage ||
    isCategoryPage ||
    isProductPage ||
    isHowPage ||
    isContactPage ||
    isAdminPage;
  const [products, setProducts] = useState<Product[]>([]),
    [category, setCategory] = useState("Todas"),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("newest");
  const [min, setMin] = useState(""),
    [max, setMax] = useState(""),
    [available, setAvailable] = useState(false),
    [sale, setSale] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null),
    [adminReady, setAdminReady] = useState(false),
    [adminUser, setAdminUser] = useState(""),
    [editing, setEditing] = useState<Product | null>(null),
    [adminTab, setAdminTab] = useState<"pokemon" | "all" | "tools">("pokemon");
  const [campaignTitle, setCampaignTitle] = useState("PROMOÇÕES");
  const [paymentNote, setPaymentNote] = useState(
    "Aceito pagamentos via Pix e Cartão de Crédito!",
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [notice, setNotice] = useState(""),
    [menuOpen, setMenuOpen] = useState(false),
    [loading, setLoading] = useState(Boolean(supabase));
  const documentTitle = selected && isProductPage
    ? `${selected.name} | tellerstore`
    : routeCategory
      ? `${routeCategory} | tellerstore`
      : isCatalogPage
        ? "Catálogo | tellerstore"
        : isCategoriesPage
          ? "Categorias | tellerstore"
          : isHowPage
            ? "Como comprar | tellerstore"
            : isContactPage
              ? "Contato | tellerstore"
              : isAdminPage
                ? "Painel admin | tellerstore"
                : "tellerstore — Seu próximo achado está aqui";

  useEffect(() => {
    document.title = documentTitle;
  }, [documentTitle]);

  useEffect(() => {
    if (routeCategory) setCategory(routeCategory);
    else if (isHome || isCatalogPage || isCategoriesPage) setCategory("Todas");
  }, [pathname, routeCategory, isHome, isCatalogPage, isCategoriesPage]);

  useEffect(() => {
    if (!isProductPage) {
      setSelected(null);
      return;
    }
    const product = products.find((item) => item.id === routeProductId);
    if (product) setSelected(product);
    else if (!loading) setSelected(null);
  }, [isProductPage, routeProductId, products, loading]);

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from("products")
      .select("*")
      .order("published_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setNotice("Não foi possível carregar o catálogo conectado.");
        else setProducts((data as Product[]) ?? []);
        setLoading(false);
      });
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user?.app_metadata.role === "admin") {
        setAdminUser(user.email ?? "");
        setAdminReady(true);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setAdminReady(user?.app_metadata.role === "admin");
      setAdminUser(
        user?.app_metadata.role === "admin" ? (user.email ?? "") : "",
      );
    });
    return () => subscription.unsubscribe();
  }, []);

  const filtered = useMemo(
    () =>
      products
        .filter(
          (p) =>
            (category === "Todas" || p.category === category) &&
            (!search.trim() ||
              `${p.name} ${p.category} ${p.description}`
                .toLocaleLowerCase("pt-BR")
                .includes(search.trim().toLocaleLowerCase("pt-BR"))) &&
            (!min || p.price >= Number(min)) &&
            (!max || p.price <= Number(max)) &&
            (!available || (p.status === "available" && p.quantity > 0)) &&
            (!sale || p.on_sale),
        )
        .sort((a, b) =>
          sort === "price-low"
            ? a.price - b.price
            : sort === "price-high"
              ? b.price - a.price
              : new Date(b.published_at).getTime() -
                new Date(a.published_at).getTime(),
        ),
    [products, category, search, min, max, available, sale, sort],
  );
  const reset = () => {
    setCategory("Todas");
    setSearch("");
    setSort("newest");
    setMin("");
    setMax("");
    setAvailable(false);
    setSale(false);
  };
  const buyLink = (p: Product) => {
    if (p.status !== "available" || p.quantity < 1)
      return "";
    const text = `Olá! Tenho interesse no produto ${p.name}, código ${p.id}, anunciado por ${money(p.price)}. Gostaria de saber se ainda está disponível.`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
  };
  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const username = String(f.get("login")).trim().toLocaleLowerCase();
    if (username !== "teller")
      return setNotice("Login de administrador inválido.");
    if (!supabase || !adminEmail)
      return setNotice(
        "Configure o Supabase e VITE_ADMIN_EMAIL para habilitar o painel.",
      );
    const { data, error } = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: String(f.get("password")),
    });
    if (error) {
      setNotice(
        "Acesso não autorizado. Confira usuário e senha de administrador.",
      );
    } else if (data.user.app_metadata.role !== "admin") {
      await supabase.auth.signOut();
      setNotice("Esta conta não tem permissão de administrador.");
    }
  };
  const save = async (e: FormEvent<HTMLFormElement>, existing?: Product) => {
    e.preventDefault();
    if (!supabase || !adminReady) return;
    const f = new FormData(e.currentTarget),
      inputImage = f.get("image") as File,
      image = imageFile ?? (inputImage.size ? inputImage : null);
    const price = Number(f.get("price"));
    const originalPriceValue = String(f.get("original_price") ?? "").trim();
    const originalPrice = originalPriceValue ? Number(originalPriceValue) : null;
    const onSale = f.get("on_sale") === "on";
    if (onSale && originalPrice === null)
      return setNotice("Informe o preço original para publicar uma promoção.");
    if (originalPrice !== null && originalPrice <= price)
      return setNotice("O preço original precisa ser maior que o preço atual.");
    let imageUrl = String(f.get("image_url") || "");
    if (image) {
      if (image.size > 5 * 1024 * 1024)
        return setNotice("A imagem ou GIF deve ter no máximo 5 MB.");
      if (
        !["image/gif", "image/jpeg", "image/png", "image/webp"].includes(
          image.type,
        )
      )
        return setNotice("Use uma imagem JPG, PNG, WebP ou GIF.");
      const path = `${crypto.randomUUID()}-${image.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(path, image);
      if (error) return setNotice(`Falha ao enviar imagem: ${error.message}`);
      imageUrl = supabase.storage.from("product-images").getPublicUrl(path)
        .data.publicUrl;
    }
    const details = Object.fromEntries(
      String(f.get("details"))
        .split("\n")
        .map((line) => line.split(":"))
        .filter(([k, v]) => k?.trim() && v?.trim())
        .map(([k, ...v]) => [k.trim(), v.join(":").trim()]),
    );
    const row = {
      name: String(f.get("name")),
      category: String(f.get("category")),
      image_url: imageUrl,
      description: String(f.get("description")),
      price,
      ...(originalPrice !== null ? { original_price: originalPrice } : {}),
      quantity: Number(f.get("quantity")),
      status: String(f.get("status")) as ProductStatus,
      featured: f.get("featured") === "on",
      on_sale: onSale,
      details,
    };
    const result = existing
      ? await supabase
          .from("products")
          .update(row)
          .eq("id", existing.id)
          .select()
          .single()
      : await supabase.from("products").insert(row).select().single();
    if (result.error)
      return setNotice(`Não foi possível salvar: ${result.error.message}`);
    setProducts((current) =>
      existing
        ? current.map((p) =>
            p.id === existing.id ? (result.data as Product) : p,
          )
        : [result.data as Product, ...current],
    );
    setSelected(null);
    setEditing(null);
    setImageFile(null);
    setNotice(existing ? "Anúncio atualizado." : "Anúncio cadastrado.");
    e.currentTarget.reset();
  };
  const remove = async (p: Product) => {
    if (
      !supabase ||
      !window.confirm(`Excluir o anúncio "${p.name}"?`)
    )
      return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return setNotice(`Não foi possível excluir: ${error.message}`);
    setProducts((list) => list.filter((item) => item.id !== p.id));
    setSelected(null);
  };
  const changeStatus = async (p: Product, status: ProductStatus) => {
    if (!supabase) return;
    const patch = { status, ...(status === "sold" ? { quantity: 0 } : {}) };
    const { data, error } = await supabase
      .from("products")
      .update(patch)
      .eq("id", p.id)
      .select()
      .single();
    if (error) return setNotice(`Não foi possível atualizar: ${error.message}`);
    setProducts((list) =>
      list.map((item) => (item.id === p.id ? (data as Product) : item)),
    );
    setSelected(data as Product);
  };
  const count = (name: string) =>
    products.filter(
      (p) => p.category === name && p.status === "available" && p.quantity > 0,
    ).length;
  const adminProducts = products.filter(
    (p) =>
      (adminTab === "all" ||
        p.category === "Pokémon Comuns" ||
        p.category === "Pokémon Shiny"),
  );
  const adminPokemonCount = products.filter(
    (p) =>
      (p.category === "Pokémon Comuns" || p.category === "Pokémon Shiny"),
  ).length;
  const availableProducts = products.filter(
    (product) => product.status === "available" && product.quantity > 0,
  );
  const whatsappMessage = createWhatsappCatalogMessage(
    products,
    campaignTitle,
    paymentNote,
  );
  const copyWhatsappMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setNotice("Mensagem copiada para a área de transferência.");
    } catch {
      setNotice("Não foi possível copiar. Selecione e copie o texto do preview.");
    }
  };
  const pasteImage = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const item = Array.from(event.clipboardData.items).find((clipboardItem) =>
      clipboardItem.type.startsWith("image/"),
    );
    const clipboardImage = item?.getAsFile();
    if (!clipboardImage) {
      setNotice("A área de transferência não contém uma imagem.");
      return;
    }
    const extensions: Record<string, string> = {
      "image/gif": "gif",
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    const extension = extensions[clipboardImage.type];
    if (!extension) {
      setNotice("A imagem copiada precisa ser JPG, PNG, WebP ou GIF.");
      return;
    }
    const pastedFile = new File(
      [clipboardImage],
      `imagem-colada-${Date.now()}.${extension}`,
      { type: clipboardImage.type },
    );
    setImageFile(pastedFile);
    setNotice("Imagem copiada pronta para publicar junto com o anúncio.");
  };

  return (
    <div className="app-shell">
      <div className="announcement">
        <i className="live-dot" /> Mercado independente do Mundo Purple{" "}
        <span>·</span> Negociação direta pelo WhatsApp
      </div>
      <header className="site-header">
        <Link className="brand" to="/" aria-label="tellerstore início">
          <i className="brand-mark">
            <b />
          </i>
          <span>
            teller<span>store</span>
          </span>
        </Link>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"}>
          {[
            ["Início", "/"],
            ["Catálogo", "/catalogo"],
            ["Categorias", "/categorias"],
            ["Como comprar", "/como-comprar"],
            ["Contato", "/contato"],
          ].map(([label, href]) => (
            <Link key={href} to={href} onClick={() => setMenuOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <label className="header-search">
            <Search size={16} />
            <input
              aria-label="Buscar produtos"
              placeholder="Buscar no catálogo"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (!isCatalogPage && !isCategoryPage) navigate("/catalogo");
              }}
            />
            <kbd>/</kbd>
          </label>
          <button
            className="icon-button menu-toggle"
            aria-label="Abrir menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu size={18} />
          </button>
          <button
            className="admin-entry"
            onClick={() => navigate("/admin")}
            aria-label="Abrir Painel admin"
            title="Painel admin"
          >
            <LogIn size={15} />
            <span>Painel admin</span>
          </button>
        </div>
      </header>
      <main>
        {isProductPage && !selected && (
          <section className="product-route-placeholder">
            <div className="empty-state">
              {loading ? (
                <>
                  <i className="loader" />
                  <p>Carregando anúncio...</p>
                </>
              ) : (
                <>
                  <strong>Anúncio não encontrado</strong>
                  <Link className="button button-primary" to="/catalogo">
                    Voltar ao catálogo <ArrowRight size={16} />
                  </Link>
                </>
              )}
            </div>
          </section>
        )}
        {isHome && (
        <section className="hero" id="inicio">
          <div className="hero-grid" />
          <div className="hero-copy">
            <span className="eyebrow">
              <i /> MERCADO DA COMUNIDADE MUNDO PURPLE
            </span>
            <h1>
              Tudo o que você procura
              <br />
              em um só <em>lugar.</em>
            </h1>
            <p>
              Pokémon, itens e achados para sua jornada no Mundo Purple. Encontre
              seu próximo achado com quem entende do jogo.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" to="/catalogo">
                Explorar produtos <ArrowRight size={17} />
              </Link>
              <Link className="text-link" to="/como-comprar">
                Como funciona <ArrowRight size={15} />
              </Link>
            </div>
            <div className="hero-proof">
              <span>
                <ShieldCheck size={16} /> Negociação direta
              </span>
              <span>
                <BadgeCheck size={16} /> Anúncios verificados
              </span>
            </div>
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="art-glow" />
            <div className="hero-art-panel">
              <span className="art-label">SEU PRÓXIMO PARCEIRO</span>
              <img src={`${artwork}448.png`} alt="Lucario" />
              <div className="art-caption">
                <span>
                  <small>EM DESTAQUE</small>
                  <strong>Novas possibilidades</strong>
                </span>
                <Sparkles size={18} />
              </div>
            </div>
            <div className="floating-chip chip-one">
              <i className="chip-icon yellow">
                <Zap size={15} />
              </i>
              <span>
                <small>CATÁLOGO</small>
                <strong>{products.length} anúncios</strong>
              </span>
            </div>
            <div className="floating-chip chip-two">
              <i className="chip-icon red">
                <Gem size={15} />
              </i>
              <span>
                <small>ACHADOS</small>
                <strong>para sua equipe</strong>
              </span>
            </div>
            <div className="hero-pokeball">
              <i />
            </div>
          </div>
          <div className="hero-bottom">
            <span>
              01 <i /> 03
            </span>
            <span>
              DESLIZE PARA DESCOBRIR <ArrowRight size={13} />
            </span>
            <span>22°54' S&nbsp; 43°12' W</span>
          </div>
        </section>
        )}
        {(isHome || isCategoriesPage) && (
        <section className="category-section section-wrap" id="categorias">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <i /> EXPLORE POR CATEGORIA
              </span>
              <h2>O que você procura?</h2>
            </div>
            <Link
              className="text-link"
              to="/catalogo"
            >
              Ver todo catálogo <ArrowRight size={15} />
            </Link>
          </div>
          <div className="category-grid">
            {categories.map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  className={`category-tile tile-${i}`}
                  key={name}
                  onClick={() => navigate(`/categorias/${slugify(name)}`)}
                >
                  <i className="category-icon">
                    <Icon size={20} />
                  </i>
                  <span className="category-info">
                    <strong>{name}</strong>
                    <small>{count(name)} disponíveis</small>
                  </span>
                  <ArrowRight className="category-arrow" size={15} />
                </button>
              );
            })}
          </div>
        </section>
        )}
        {(isCatalogPage || isCategoryPage) && (
        <section className="catalog-section section-wrap" id="catalogo">
          <div className="section-heading catalog-heading">
            <div>
              <span className="eyebrow">
                <i /> VITRINE DO MERCADO
              </span>
              <h2>
                {routeCategory ?? "Encontre seu próximo"} <em>{routeCategory ? "" : "achado."}</em>
              </h2>
            </div>
            <div className="catalog-count">
              <strong>{filtered.length.toString().padStart(2, "0")}</strong>
              <span>
                itens
                <br />
                encontrados
              </span>
            </div>
          </div>
          <div className="catalog-toolbar">
            <div className="filter-categories">
              <button
                className={
                  category === "Todas" ? "filter-chip active" : "filter-chip"
                }
                onClick={() => setCategory("Todas")}
              >
                Todos
              </button>
              {categories.map((item) => (
                <button
                  key={item}
                  className={
                    category === item ? "filter-chip active" : "filter-chip"
                  }
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="filters-row">
              <label className="catalog-search">
                <Search size={16} />
                <input
                  aria-label="Pesquisar no catálogo"
                  placeholder="Nome ou palavra-chave"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <label className="select-wrap">
                <ArrowDownWideNarrow size={15} />
                <select
                  aria-label="Ordenar produtos"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">Mais recentes</option>
                  <option value="price-low">Menor preço</option>
                  <option value="price-high">Maior preço</option>
                </select>
                <ChevronDown size={14} />
              </label>
              <button
                className={
                  available ? "toggle-filter selected" : "toggle-filter"
                }
                onClick={() => setAvailable(!available)}
              >
                <i className="toggle-dot" /> Disponíveis
              </button>
              <button
                className={sale ? "toggle-filter selected" : "toggle-filter"}
                onClick={() => setSale(!sale)}
              >
                <Tag size={14} /> Em oferta
              </button>
            </div>
            <div className="price-filters">
              <span>Faixa de preço</span>
              <label>
                R${" "}
                <input
                  aria-label="Preço mínimo"
                  type="number"
                  min="0"
                  placeholder="mín."
                  value={min}
                  onChange={(e) => setMin(e.target.value)}
                />
              </label>
              <span>—</span>
              <label>
                R${" "}
                <input
                  aria-label="Preço máximo"
                  type="number"
                  min="0"
                  placeholder="máx."
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                />
              </label>
              <button className="clear-filters" onClick={reset}>
                <X size={13} /> Limpar filtros
              </button>
            </div>
          </div>
          {loading ? (
            <div className="empty-state">
              <i className="loader" />
              <p>Carregando anúncios...</p>
            </div>
          ) : filtered.length ? (
            <div className="product-grid">
              {filtered.map((p) => (
                <article className="product-card" key={p.id}>
                  <button
                    className="product-image"
                    onClick={() => navigate(`/produto/${encodeURIComponent(p.id)}`)}
                    aria-label={`Ver ${p.name}`}
                  >
                    <img src={p.image_url} alt={p.name} loading="lazy" />
                    <span className="product-badges">
                      {p.featured && (
                        <i className="badge badge-featured">DESTAQUE</i>
                      )}
                      {p.on_sale && <i className="badge badge-sale">OFERTA</i>}
                    </span>
                    <span
                      className={
                        p.status === "available" && p.quantity > 0
                          ? "stock-indicator in-stock"
                          : "stock-indicator out-stock"
                      }
                    >
                      <i />{" "}
                      {p.status === "available"
                        ? p.quantity > 0
                          ? "Disponível"
                          : "Esgotado"
                        : p.status === "reserved"
                          ? "Reservado"
                          : "Vendido"}
                    </span>
                    <i className="image-open">
                      <ArrowRight size={16} />
                    </i>
                  </button>
                  <div className="product-info">
                    <div className="product-category">
                      {p.category}
                      <span>·</span> #{p.id.slice(-3)}
                    </div>
                    <button
                      className="product-name"
                      onClick={() => navigate(`/produto/${encodeURIComponent(p.id)}`)}
                    >
                      {p.name}
                    </button>
                    <p className="product-description">{p.description}</p>
                    <div className="product-footer">
                      <span className="product-price-stack">
                        {p.on_sale && typeof p.original_price === "number" && (
                          <del>De {money(p.original_price)}</del>
                        )}
                        <strong>{money(p.price)}</strong>
                      </span>
                      <button
                        className="view-product"
                        onClick={() => navigate(`/produto/${encodeURIComponent(p.id)}`)}
                      >
                        Ver produto <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={24} />
              <strong>Nenhum anúncio encontrado</strong>
              <p>Tente mudar a busca ou remover algum filtro.</p>
              <button className="button button-outline" onClick={reset}>
                Limpar filtros
              </button>
            </div>
          )}
        </section>
        )}
        {isHowPage && (
        <section className="how-section" id="como-comprar">
          <div className="section-wrap how-inner">
            <div className="how-intro">
              <span className="eyebrow">
                <i /> SIMPLES E DIRETO
              </span>
              <h2>
                Seu próximo item,
                <br />
                <em>sem complicação.</em>
              </h2>
              <p>
                Sem checkout complicado. Você conversa com o vendedor, tira suas
                dúvidas e combina os detalhes com tranquilidade.
              </p>
              <Link className="button button-primary" to="/catalogo">
                Escolher um anúncio <ArrowRight size={16} />
              </Link>
            </div>
            <div className="steps">
              {[
                [
                  "01",
                  Search,
                  "Encontre o que procura",
                  "Explore as categorias e use os filtros para achar o anúncio certo.",
                ],
                [
                  "02",
                  ShoppingBag,
                  "Confira os detalhes",
                  "Veja disponibilidade, informações e condições de cada anúncio.",
                ],
                [
                  "03",
                  ArrowRight,
                  "Converse pelo WhatsApp",
                  "Fale diretamente com o vendedor para confirmar e combinar a compra.",
                ],
              ].map(([n, Icon, title, text]) => (
                <div className="step" key={String(n)}>
                  <span className="step-number">{String(n)}</span>
                  <i className="step-icon">
                    <Icon size={20} />
                  </i>
                  <div>
                    <h3>{String(title)}</h3>
                    <p>{String(text)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        )}
        {isContactPage && (
        <section className="contact-band section-wrap" id="contato">
          <i className="contact-symbol">
            <span />
          </i>
          <div>
            <span className="eyebrow">
              <i /> PRECISA DE AJUDA?
            </span>
            <h2>Vamos encontrar o que falta na sua jornada.</h2>
            <p>
              Fale com a gente sobre disponibilidade, anúncios ou qualquer
              dúvida.
            </p>
          </div>
          <a
            className="button button-light"
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noreferrer"
          >
            Falar com vendedor <ArrowRight size={16} />
          </a>
        </section>
        )}
      </main>
      {!isKnownPage && (
        <div className="not-found-page">
          <h1>Essa página não existe</h1>
          <Link className="button button-primary" to="/">
            Voltar ao início <ArrowRight size={16} />
          </Link>
        </div>
      )}
      <footer className="site-footer">
        <Link className="brand" to="/" aria-label="tellerstore início">
          <i className="brand-mark">
            <b />
          </i>
          <span>
            teller<span>store</span>
          </span>
        </Link>
        <span>Um mercado independente para sua próxima aventura no Mundo Purple.</span>
        <span className="footer-copy">
          © 2026 tellerstore <i /> Catálogo independente de revenda
        </span>
        <Link className="admin-link" to="/admin">
          Área do administrador
        </Link>
      </footer>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Fechar aviso">
            <X size={15} />
          </button>
        </div>
      )}
      {selected && isProductPage && (
        <div
          className={isProductPage ? "product-route-wrap" : "overlay"}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) navigate("/catalogo");
          }}
        >
          <section
            className="detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Detalhes de ${selected.name}`}
          >
            <button
              className="modal-close"
              onClick={() => navigate("/catalogo")}
              aria-label="Fechar"
            >
              <X size={19} />
            </button>
            <div className="detail-image">
              <img src={selected.image_url} alt={selected.name} />
            </div>
            <div className="detail-content">
              <span className="eyebrow">
                <i />
                {selected.category.toUpperCase()}
              </span>
              <h2>{selected.name}</h2>
              <div className="detail-price">
                {selected.on_sale && typeof selected.original_price === "number" && (
                  <del>De {money(selected.original_price)}</del>
                )}
                <strong>{money(selected.price)}</strong>
              </div>
              <span
                className={
                  selected.status === "available" && selected.quantity
                    ? "detail-stock in-stock"
                    : "detail-stock out-stock"
                }
              >
                <i />
                {selected.status === "available"
                  ? selected.quantity
                    ? `${selected.quantity} disponível(is)`
                    : "Esgotado"
                  : selected.status === "reserved"
                    ? "Reservado"
                    : "Vendido"}
              </span>
              <p className="detail-description">{selected.description}</p>
              {Object.entries(selected.details ?? {}).length > 0 && (
                <div className="detail-facts">
                  {Object.entries(selected.details).map(([k, v]) => (
                    <div key={k}>
                      <span>{k}</span>
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
              )}
              <div className="detail-code">
                CÓDIGO DO ANÚNCIO <b>{selected.id}</b>
              </div>
              {buyLink(selected) ? (
                <a
                  className="button button-primary buy-button"
                  target="_blank"
                  rel="noreferrer"
                  href={buyLink(selected)}
                >
                  Comprar pelo WhatsApp <ArrowRight size={17} />
                </a>
              ) : (
                <button className="button button-disabled buy-button" disabled>
                  {selected.status === "reserved"
                    ? "Anúncio reservado"
                    : selected.status === "sold"
                      ? "Anúncio vendido"
                      : selected.quantity < 1
                        ? "Anúncio esgotado"
                        : "Fale com o vendedor"}
                </button>
              )}
              {adminReady && (
                <div className="admin-product-actions">
                  <button
                    onClick={() => {
                      setEditing(selected);
                      navigate("/admin");
                    }}
                  >
                    Editar
                  </button>
                  <button onClick={() => changeStatus(selected, "available")}>
                    Disponível
                  </button>
                  <button onClick={() => changeStatus(selected, "reserved")}>
                    Reservar
                  </button>
                  <button onClick={() => changeStatus(selected, "sold")}>
                    Vendido
                  </button>
                  <button onClick={() => remove(selected)}>Excluir</button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
      {isAdminPage && (
        <div
          className="admin-route-wrap"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              navigate("/");
              setEditing(null);
            }
          }}
        >
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Painel administrativo"
          >
            <button
              className="modal-close"
              onClick={() => {
                navigate("/");
                setEditing(null);
              }}
              aria-label="Fechar"
            >
              <X size={19} />
            </button>
            <span className="eyebrow">
              <i /> GESTÃO DE ANÚNCIOS
            </span>
            <h2>Painel admin</h2>
            {adminReady ? (
              <>
                <div className="admin-session">
                  <i>
                    <Check size={16} />
                  </i>
                  <div>
                    <strong>Acesso de administrador</strong>
                    <small>{adminUser}</small>
                  </div>
                  <button
                    onClick={async () => {
                      await supabase?.auth.signOut();
                      setAdminReady(false);
                    }}
                  >
                    Sair
                  </button>
                </div>
                <div className="admin-list">
                  <div className="admin-tabs" role="tablist" aria-label="Tipo de anúncio">
                    <button
                      className={adminTab === "pokemon" ? "active" : ""}
                      role="tab"
                      aria-selected={adminTab === "pokemon"}
                      onClick={() => {
                        setAdminTab("pokemon");
                        setEditing(null);
                      }}
                    >
                      Pokémon <span>{adminPokemonCount}</span>
                    </button>
                    <button
                      className={adminTab === "all" ? "active" : ""}
                      role="tab"
                      aria-selected={adminTab === "all"}
                      onClick={() => {
                        setAdminTab("all");
                        setEditing(null);
                      }}
                    >
                      Todos os anúncios <span>{products.length}</span>
                    </button>
                    <button
                      className={adminTab === "tools" ? "active" : ""}
                      role="tab"
                      aria-selected={adminTab === "tools"}
                      onClick={() => {
                        setAdminTab("tools");
                        setEditing(null);
                      }}
                    >
                      <Wrench size={13} /> Ferramentas
                    </button>
                  </div>
                  {adminTab !== "tools" && (
                    <>
                  <div className="form-title">
                    <h3>
                      {adminTab === "pokemon" ? "Pokémon" : "Todos os anúncios"} ({adminProducts.length})
                    </h3>
                    <button onClick={() => setEditing(null)}>
                      {adminTab === "pokemon" ? "+ Adicionar Pokémon" : "+ Novo anúncio"}
                    </button>
                  </div>
                  {adminProducts.length ? (
                    adminProducts.map((p) => (
                      <div className="admin-list-row" key={p.id}>
                        <span>
                          <strong>{p.name}</strong>
                          <small>
                            {p.category} · {p.on_sale && typeof p.original_price === "number"
                              ? `${money(p.original_price)} por ${money(p.price)}`
                              : money(p.price)} ·{" "}
                            {p.status === "available"
                              ? `${p.quantity} disponível(is)`
                              : p.status === "reserved"
                                ? "Reservado"
                                : "Vendido"}
                          </small>
                        </span>
                        <button onClick={() => setEditing(p)}>Editar</button>
                        <button onClick={() => remove(p)}>Excluir</button>
                      </div>
                    ))
                  ) : (
                    <p className="admin-empty">
                      {adminTab === "pokemon"
                        ? "Nenhum Pokémon cadastrado. Use o formulário abaixo para adicionar o primeiro."
                        : "Nenhum anúncio real cadastrado ainda."}
                    </p>
                  )}
                    </>
                  )}
                </div>
                {adminTab === "tools" && (
                  <section className="admin-tools">
                    <div className="form-title">
                      <div>
                        <h3>Mensagem para WhatsApp</h3>
                        <span>
                          {availableProducts.length} produtos disponíveis incluídos
                        </span>
                      </div>
                      <MessageSquareText size={18} />
                    </div>
                    <label>
                      Título da campanha
                      <input
                        value={campaignTitle}
                        onChange={(event) => setCampaignTitle(event.target.value)}
                        placeholder="Ex.: PROMOÇÕES DE DEZEMBRO"
                      />
                    </label>
                    <label>
                      Mensagem de pagamento
                      <input
                        value={paymentNote}
                        onChange={(event) => setPaymentNote(event.target.value)}
                        placeholder="Ex.: Aceito pagamentos via Pix e Cartão de Crédito!"
                      />
                    </label>
                    <label>
                      Prévia da mensagem
                      <textarea
                        className="whatsapp-preview"
                        readOnly
                        rows={Math.min(18, Math.max(8, availableProducts.length * 5 + 3))}
                        value={whatsappMessage}
                      />
                    </label>
                    <div className="export-actions">
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={copyWhatsappMessage}
                      >
                        <Copy size={15} /> Copiar mensagem
                      </button>
                      <a
                        className="button button-primary"
                        href={`https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Abrir no WhatsApp <ExternalLink size={15} />
                      </a>
                    </div>
                  </section>
                )}
                {adminTab !== "tools" && (
                <form
                  className="admin-form"
                  onSubmit={(e) => save(e, editing ?? undefined)}
                >
                  <div className="form-title">
                    <h3>
                      {editing ? `Editar ${editing.name}` : "Novo anúncio"}
                    </h3>
                    <span>Campos com * obrigatórios</span>
                  </div>
                  <label>
                    Nome do produto *
                    <input
                      key={`name-${editing?.id ?? "new"}`}
                      name="name"
                      required
                      placeholder="Ex.: Pikachu nível 50"
                      defaultValue={editing?.name}
                    />
                  </label>
                  <div className="form-grid">
                    <label>
                      Categoria *
                      <select
                        key={`category-${editing?.id ?? adminTab}`}
                        name="category"
                        required
                        defaultValue={
                          editing?.category ??
                          (adminTab === "pokemon" ? "Pokémon Comuns" : "")
                        }
                      >
                        <option value="" disabled>
                          Selecione
                        </option>
                        {categories.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Preço atual (R$) *
                      <input
                        key={`price-${editing?.id ?? "new"}`}
                        name="price"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        placeholder="0,00"
                        defaultValue={editing?.price}
                      />
                    </label>
                  </div>
                  <label className="form-full">
                    Preço original (De R$; obrigatório em promoção)
                    <input
                      key={`original-price-${editing?.id ?? "new"}`}
                      name="original_price"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Deixe vazio se não estiver em promoção"
                      defaultValue={editing?.original_price ?? ""}
                    />
                  </label>
                  <label>
                    Descrição *
                    <textarea
                      key={`description-${editing?.id ?? "new"}`}
                      name="description"
                      required
                      rows={2}
                      placeholder="Descreva o anúncio"
                      defaultValue={editing?.description}
                    />
                  </label>
                  <div className="form-grid">
                    <label>
                      Quantidade *
                      <input
                        key={`quantity-${editing?.id ?? "new"}`}
                        name="quantity"
                        type="number"
                        min="0"
                        required
                        defaultValue={editing?.quantity ?? 1}
                      />
                    </label>
                    <label>
                      Status
                      <select
                        key={`status-${editing?.id ?? "new"}`}
                        name="status"
                        defaultValue={editing?.status ?? "available"}
                      >
                        <option value="available">Disponível</option>
                        <option value="reserved">Reservado</option>
                        <option value="sold">Vendido</option>
                      </select>
                    </label>
                  </div>
                  <div className="image-field">
                    <span className="image-field-label">
                      Imagem ou GIF animado
                    </span>
                    <div
                      className="image-paste-zone"
                      role="button"
                      tabIndex={0}
                      aria-label="Área para colar imagem ou print com Ctrl+V"
                      onClick={(event) => event.currentTarget.focus()}
                      onPaste={pasteImage}
                    >
                      <ClipboardPaste size={18} />
                      <span>
                        {imageFile
                          ? imageFile.name
                          : "Clique aqui e cole uma imagem ou print com Ctrl+V"}
                      </span>
                      {imageFile && <small>Imagem pronta para envio</small>}
                    </div>
                    <label className="image-file-label">
                      Escolher arquivo
                      <input
                        name="image"
                        type="file"
                        accept="image/gif,image/jpeg,image/png,image/webp,.gif"
                        onChange={(event) =>
                          setImageFile(event.currentTarget.files?.[0] ?? null)
                        }
                      />
                    </label>
                    <small>
                      Selecione um arquivo ou copie a imagem e cole na área acima.
                      GIFs continuam animados; limite de 5 MB.
                    </small>
                    <small>Ou informe uma URL de imagem/GIF abaixo</small>
                    <label className="image-url-label">
                      URL da imagem ou GIF
                      <input
                        key={`image-url-${editing?.id ?? "new"}`}
                        name="image_url"
                        type="url"
                        placeholder="https://..."
                        defaultValue={editing?.image_url}
                      />
                    </label>
                  </div>
                  <label>
                    Informações extras{" "}
                    <small>Uma por linha, formato Campo: valor</small>
                    <textarea
                      key={`details-${editing?.id ?? "new"}`}
                      name="details"
                      rows={2}
                      placeholder={"Nível: 50\nNatureza: Modest"}
                      defaultValue={Object.entries(editing?.details ?? {})
                        .map(([k, v]) => `${k}: ${v}`)
                        .join("\n")}
                    />
                  </label>
                  <div className="form-checks">
                    <label>
                      <input
                        key={`featured-${editing?.id ?? "new"}`}
                        name="featured"
                        type="checkbox"
                        defaultChecked={editing?.featured}
                      />{" "}
                      Destaque
                    </label>
                    <label>
                      <input
                        key={`sale-${editing?.id ?? "new"}`}
                        name="on_sale"
                        type="checkbox"
                        defaultChecked={editing?.on_sale}
                      />{" "}
                      Em promoção
                    </label>
                  </div>
                  <button className="button button-primary form-submit">
                    {editing ? "Salvar alterações" : "Publicar anúncio"}{" "}
                    <ArrowRight size={16} />
                  </button>
                </form>
                )}
              </>
            ) : (
              <>
                <p className="admin-lead">
                  Entre com sua conta Supabase autorizada para cadastrar e
                  atualizar anúncios.
                </p>
                {(!supabase || !adminEmail) && (
                  <div className="config-warning">
                    Configure <code>VITE_SUPABASE_URL</code>,
                    <code> VITE_SUPABASE_ANON_KEY</code> e
                    <code> VITE_ADMIN_EMAIL</code> nas variáveis do projeto
                    Vercel e faça um novo deploy. O schema Supabase só precisa
                    ser instalado uma vez.
                  </div>
                )}
                <form className="login-form" onSubmit={login}>
                  <label>
                    Login
                    <input
                      name="login"
                      type="text"
                      required
                      autoComplete="username"
                      placeholder="Usuário"
                    />
                  </label>
                  <label>
                    Senha
                    <input
                      name="password"
                      type="password"
                      required
                      autoComplete="current-password"
                      placeholder="Senha"
                    />
                  </label>
                  <button
                    className="button button-primary form-submit"
                    disabled={!supabase || !adminEmail}
                  >
                    Entrar <ArrowRight size={16} />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
