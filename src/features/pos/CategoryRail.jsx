function getCategoryShortLabel(name) {
  if (!name) return 'All';
  const trimmed = name.trim();
  if (trimmed.length <= 6) return trimmed;
  return trimmed.slice(0, 5);
}

export function CategoryRail({
  categories,
  products,
  selectedCategoryId,
  onSelectCategory,
}) {
  return (
    <aside
      aria-label="Drink categories"
      className="rounded-3xl bg-primary text-on-primary p-2.5 flex lg:flex-col items-center gap-2.5 overflow-x-auto lg:sticky lg:top-20 lg:min-h-[calc(100vh-112px)]"
    >
      <button
        type="button"
        onClick={() => onSelectCategory('all')}
        title={`All Drinks (${products.length})`}
        className={`w-13 h-13 rounded-2xl flex flex-col items-center justify-center shrink-0 transition-all duration-100 ease-out cursor-pointer ${
          selectedCategoryId === 'all'
            ? 'bg-accent text-on-primary shadow-sm font-semibold'
            : 'bg-white/10 text-on-primary-container hover:bg-white/15'
        }`}
      >
        <span className="label-sm leading-tight">All</span>
        <span className="mono-sm text-[10px] opacity-85">
          {products.length}
        </span>
      </button>

      {categories.map((cat) => {
        const active = Number(selectedCategoryId) === Number(cat.id);
        const count = products.filter(
          (p) => Number(p.category_id) === Number(cat.id)
        ).length;

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            title={`${cat.name} (${count})`}
            className={`w-13 h-13 rounded-2xl flex flex-col items-center justify-center px-1 shrink-0 transition-all duration-100 ease-out cursor-pointer ${
              active
                ? 'bg-accent text-on-primary shadow-sm font-semibold'
                : 'bg-white/10 text-on-primary-container hover:bg-white/15'
            }`}
          >
            <span className="label-sm leading-tight truncate max-w-full">
              {getCategoryShortLabel(cat.name)}
            </span>
            <span className="mono-sm text-[10px] opacity-85">{count}</span>
          </button>
        );
      })}
    </aside>
  );
}
