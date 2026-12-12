import { useState } from 'react';
import { categoriesApi } from '../../lib/api';

export function CategoryManagerModal({ categories, onClose, onChanged }) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleCreate(event) {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    setErrorMessage('');
    setIsCreating(true);
    try {
      await categoriesApi.create({ name: trimmed });
      setNewName('');
      await onChanged();
    } catch (err) {
      if (err?.status === 422 && err?.data?.errors?.name?.[0]) {
        setErrorMessage(err.data.errors.name[0]);
      } else {
        setErrorMessage(err?.message || 'Failed to create category.');
      }
    } finally {
      setIsCreating(false);
    }
  }

  function startEdit(category) {
    setEditingId(category.id);
    setEditingName(category.name);
    setErrorMessage('');
  }

  async function handleSaveEdit(id) {
    const trimmed = editingName.trim();
    if (!trimmed) return;

    setErrorMessage('');
    setBusyId(id);
    try {
      await categoriesApi.update(id, { name: trimmed });
      setEditingId(null);
      setEditingName('');
      await onChanged();
    } catch (err) {
      if (err?.status === 422 && err?.data?.errors?.name?.[0]) {
        setErrorMessage(err.data.errors.name[0]);
      } else {
        setErrorMessage(err?.message || 'Failed to rename category.');
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(category) {
    setErrorMessage('');
    setBusyId(category.id);
    try {
      await categoriesApi.remove(category.id);
      await onChanged();
    } catch (err) {
      if (err?.status === 409) {
        setErrorMessage(
          err.message || 'Cannot delete a category that still has products.'
        );
      } else {
        setErrorMessage(err?.message || 'Failed to delete category.');
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-surface-container-lowest p-6 sm:p-7 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.12)] space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-secondary label-sm mb-1.5">
              Menu Structure
            </span>
            <h2 id="category-modal-title" className="headline-md text-on-surface">
              Manage Categories
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-error-container px-4 py-3 text-error body-sm font-medium"
          >
            {errorMessage}
          </div>
        )}

        {/* Create Category Form */}
        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New category (e.g., Frappe)"
            className="flex-1 h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            required
          />
          <button
            type="submit"
            disabled={isCreating || !newName.trim()}
            className="h-11 px-5 rounded-full bg-primary text-on-primary label-md hover:bg-primary-container disabled:opacity-50 cursor-pointer shrink-0"
          >
            {isCreating ? 'Adding...' : 'Add'}
          </button>
        </form>

        {/* Category List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {categories.length === 0 ? (
            <p className="body-sm text-on-surface-variant text-center py-6">
              No categories yet. Add your first category above.
            </p>
          ) : (
            categories.map((category) => {
              const isEditing = editingId === category.id;
              const isBusy = busyId === category.id;
              const count = category.products_count ?? 0;

              return (
                <div
                  key={category.id}
                  className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-center justify-between gap-3"
                >
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 h-9 px-3 rounded-xl bg-surface-container-lowest border border-accent text-on-surface body-sm focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveEdit(category.id)}
                        className="px-3 py-1.5 rounded-full bg-primary text-on-primary label-sm cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-2.5 py-1.5 rounded-full text-on-surface-variant label-sm hover:text-on-surface cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <p className="title-sm text-on-surface truncate">
                          {category.name}
                        </p>
                        <p className="mono-sm text-[11px] text-on-surface-variant">
                          {count} {count === 1 ? 'drink' : 'drinks'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(category)}
                          className="px-3 py-1.5 rounded-full bg-surface-container-lowest text-on-surface label-sm hover:bg-accent-soft hover:text-secondary transition-colors cursor-pointer"
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(category)}
                          className="px-3 py-1.5 rounded-full bg-error-container/70 text-error label-sm hover:bg-error-container disabled:opacity-50 cursor-pointer"
                        >
                          {isBusy ? '...' : 'Delete'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-primary text-on-primary label-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
