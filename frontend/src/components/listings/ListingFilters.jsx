import './ListingFilters.css';

const DIETARY_OPTIONS = [
  { value: '', label: 'Any dietary tag' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'gluten-free', label: 'Gluten-free' },
  { value: 'halal', label: 'Halal' },
  { value: 'dairy-free', label: 'Dairy-free' },
];

const DISCOUNT_OPTIONS = [
  { value: '', label: 'Any discount' },
  { value: '20', label: '20% or more' },
  { value: '30', label: '30% or more' },
  { value: '50', label: '50% or more' },
  { value: '70', label: '70% or more' },
];

// Each value maps directly to backend GET /api/listings sort + order params
const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'price:asc', label: 'Price: Low to High' },
  { value: 'price:desc', label: 'Price: High to Low' },
  { value: 'title:asc', label: 'Title: A to Z' },
  { value: 'updatedAt:desc', label: 'Recently updated' },
];

export function ListingFilters({
  filters,
  categories = [],
  onFilterChange,
  onReset,
  priceRangeInvalid = false,
}) {
  return (
    <section className="listing-filters card" aria-label="Filter and sort surplus batches">
      <div className="listing-filters__grid">
        {/* Search by title or description (M02.02) */}
        <div className="listing-filters__field listing-filters__field--search">
          <label htmlFor="filter-search" className="listing-filters__label">
            Search batches
          </label>
          <input
            id="filter-search"
            type="search"
            className="listing-filters__input"
            placeholder="Search by food item or description..."
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
          />
        </div>

        {/* Category filter from GET /api/categories (M02.02) */}
        <div className="listing-filters__field">
          <label htmlFor="filter-category" className="listing-filters__label">
            Category
          </label>
          <select
            id="filter-category"
            className="listing-filters__select"
            value={filters.categoryId}
            onChange={(e) => onFilterChange('categoryId', e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Price range in AZN, converted to qepik when calling API (M02.02) */}
        <div className="listing-filters__field">
          <label htmlFor="filter-min-price" className="listing-filters__label">
            Min price (AZN)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            step="0.50"
            className="listing-filters__input"
            placeholder="0.00"
            value={filters.minPriceAzn}
            onChange={(e) => onFilterChange('minPriceAzn', e.target.value)}
          />
        </div>

        <div className="listing-filters__field">
          <label htmlFor="filter-max-price" className="listing-filters__label">
            Max price (AZN)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            step="0.50"
            className="listing-filters__input"
            placeholder="Any"
            value={filters.maxPriceAzn}
            onChange={(e) => onFilterChange('maxPriceAzn', e.target.value)}
          />
        </div>

        {/* Availability filter (M02.02) */}
        <div className="listing-filters__field">
          <label htmlFor="filter-availability" className="listing-filters__label">
            Availability
          </label>
          <select
            id="filter-availability"
            className="listing-filters__select"
            value={filters.available}
            onChange={(e) => onFilterChange('available', e.target.value)}
          >
            <option value="">All batches</option>
            <option value="true">Available only</option>
          </select>
        </div>

        {/* FoodRescue filter 1: Dietary tag (M02.03) */}
        <div className="listing-filters__field">
          <label htmlFor="filter-dietary" className="listing-filters__label">
            Dietary tag
          </label>
          <select
            id="filter-dietary"
            className="listing-filters__select"
            value={filters.dietaryTag}
            onChange={(e) => onFilterChange('dietaryTag', e.target.value)}
          >
            {DIETARY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* FoodRescue filter 2: Minimum discount percentage (M02.03) */}
        <div className="listing-filters__field">
          <label htmlFor="filter-discount" className="listing-filters__label">
            Minimum discount
          </label>
          <select
            id="filter-discount"
            className="listing-filters__select"
            value={filters.minDiscount}
            onChange={(e) => onFilterChange('minDiscount', e.target.value)}
          >
            {DISCOUNT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort selector (M02.04) */}
        <div className="listing-filters__field">
          <label htmlFor="filter-sort" className="listing-filters__label">
            Sort by
          </label>
          <select
            id="filter-sort"
            className="listing-filters__select"
            value={filters.sortOption}
            onChange={(e) => onFilterChange('sortOption', e.target.value)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="listing-filters__footer">
        {priceRangeInvalid ? (
          <p className="listing-filters__warning" role="alert">
            Min price cannot be greater than max price.
          </p>
        ) : (
          <span className="listing-filters__hint">
            Prices are shown in AZN and filtered on the server.
          </span>
        )}

        <button
          type="button"
          className="btn btn--secondary"
          onClick={onReset}
        >
          Reset Filters
        </button>
      </div>
    </section>
  );
}

export default ListingFilters;
