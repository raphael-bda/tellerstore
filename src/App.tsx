import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownWideNarrow,
  ArrowRight,
  BadgeCheck,
  Box,
  Check,
  ChevronDown,
  ClipboardPaste,
  Gem,
  Heart,
  House,
  LogIn,
  Menu,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  X,
  Zap,
} from "lucide-react";
import { supabase, type Product, type ProductStatus } from "./lib/supabase";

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

function App() {
  const [products, setProducts] = useState<Product[]>([]),
    [category, setCategory] = useState("Todas"),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("newest");
  const [min, setMin] = useState(""),
    [max, setMax] = useState(""),
    [available, setAvailable] = useState(false),
    [sale, setSale] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null),
    [adminOpen, setAdminOpen] = useState(false),
    [adminReady, setAdminReady] = useState(false),
    [adminUser, setAdminUser] = useState(""),
    [editing, setEditing] = useState<Product | null>(null),
    [adminTab, setAdminTab] = useState<"pokemon" | "all">("pokemon");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [notice, setNotice] = useState(""),
    [menuOpen, setMenuOpen] = useState(false),
    [loading, setLoading] = useState(Boolean(supabase));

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
      price: Number(f.get("price")),
      quantity: Number(f.get("quantity")),
      status: String(f.get("status")) as ProductStatus,
      featured: f.get("featured") === "on",
      on_sale: f.get("on_sale") === "on",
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
        <a className="brand" href="#inicio" aria-label="tellerstore início">
          <i className="brand-mark">
            <b />
          </i>
          <span>
            teller<span>store</span>
          </span>
        </a>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"}>
          {[
            ["Início", "#inicio"],
            ["Catálogo", "#catalogo"],
            ["Categorias", "#categorias"],
            ["Como comprar", "#como-comprar"],
            ["Contato", "#contato"],
          ].map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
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
                document
                  .querySelector("#catalogo")
                  ?.scrollIntoView({ behavior: "smooth" });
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
            onClick={() => setAdminOpen(true)}
            aria-label="Abrir Painel admin"
            title="Painel admin"
          >
            <LogIn size={15} />
            <span>Painel admin</span>
          </button>
        </div>
      </header>
      <main>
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
              <a className="button button-primary" href="#catalogo">
                Explorar produtos <ArrowRight size={17} />
              </a>
              <a className="text-link" href="#como-comprar">
                Como funciona <ArrowRight size={15} />
              </a>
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
        <section className="category-section section-wrap" id="categorias">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <i /> EXPLORE POR CATEGORIA
              </span>
              <h2>O que você procura?</h2>
            </div>
            <a
              className="text-link"
              href="#catalogo"
              onClick={() => setCategory("Todas")}
            >
              Ver todo catálogo <ArrowRight size={15} />
            </a>
          </div>
          <div className="category-grid">
            {categories.map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  className={`category-tile tile-${i}`}
                  key={name}
                  onClick={() => {
                    setCategory(name);
                    document
                      .querySelector("#catalogo")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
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
        <section className="catalog-section section-wrap" id="catalogo">
          <div className="section-heading catalog-heading">
            <div>
              <span className="eyebrow">
                <i /> VITRINE DO MERCADO
              </span>
              <h2>
                Encontre seu próximo <em>achado.</em>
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
                    onClick={() => setSelected(p)}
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
                      onClick={() => setSelected(p)}
                    >
                      {p.name}
                    </button>
                    <p className="product-description">{p.description}</p>
                    <div className="product-footer">
                      <strong>{money(p.price)}</strong>
                      <button
                        className="view-product"
                        onClick={() => setSelected(p)}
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
              <a className="button button-primary" href="#catalogo">
                Escolher um anúncio <ArrowRight size={16} />
              </a>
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
      </main>
      <footer className="site-footer">
        <a className="brand" href="#inicio" aria-label="tellerstore início">
          <i className="brand-mark">
            <b />
          </i>
          <span>
            teller<span>store</span>
          </span>
        </a>
        <span>Um mercado independente para sua próxima aventura no Mundo Purple.</span>
        <span className="footer-copy">
          © 2026 tellerstore <i /> Catálogo independente de revenda
        </span>
        <a
          className="admin-link"
          href="#admin"
          onClick={(e) => {
            e.preventDefault();
            setAdminOpen(true);
          }}
        >
          Área do administrador
        </a>
      </footer>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Fechar aviso">
            <X size={15} />
          </button>
        </div>
      )}
      {selected && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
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
              onClick={() => setSelected(null)}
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
              <div className="detail-price">{money(selected.price)}</div>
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
                      setSelected(null);
                      setAdminOpen(true);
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
      {adminOpen && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setAdminOpen(false);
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
                setAdminOpen(false);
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
                  </div>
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
                            {p.category} · {money(p.price)} ·{" "}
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
                </div>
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
                      Preço (R$) *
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
