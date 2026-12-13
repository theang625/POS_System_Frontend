export function CategoryRail({
  categories,
  products,
  selectedCategoryId,
  onSelectCategory,
}) {
  return (
    <div
      aria-label="Drink categories"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      <button
        type="button"
        onClick={() => onSelectCategory('all')}
        className={`h-9 px-3.5 rounded-xl inline-flex items-center gap-2 shrink-0 label-md font-medium transition-all duration-150 cursor-pointer border ${
          selectedCategoryId === 'all'
            ? 'bg-primary text-on-primary border-primary shadow-xs'
            : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-low'
        }`}
      >
        <span>All Drinks</span>
        <span
          className={`px-1.5 py-0.5 rounded-md mono-sm text-[11px] ${
            selectedCategoryId === 'all'
              ? 'bg-white/15 text-on-primary'
              : 'bg-surface-container-low text-on-surface-variant'
          }`}
        >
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
            className={`h-9 px-3.5 rounded-xl inline-flex items-center gap-2 shrink-0 label-md font-medium transition-all duration-150 cursor-pointer border ${
              active
                ? 'bg-primary text-on-primary border-primary shadow-xs'
                : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <span>{cat.name}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md mono-sm text-[11px] ${
                active
                  ? 'bg-white/15 text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
