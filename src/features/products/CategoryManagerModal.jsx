import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastContext';
import { categoriesApi } from '../../lib/api';

export function CategoryManagerModal({ categories, onClose, onChanged }) {
  const { showToast } = useToast();
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmDeleteCat, setConfirmDeleteCat] = useState(null);

  async function handleCreate(event) {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    setErrorMessage('');
    setIsCreating(true);
    try {
      await categoriesApi.create({ name: trimmed });
      setNewName('');
      showToast({
        title: 'Category added',
        description: `"${trimmed}" is now available.`,
        tone: 'success',
      });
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
      showToast({
        title: 'Category renamed',
        description: `Updated to "${trimmed}".`,
        tone: 'success',
      });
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

  async function handleConfirmDelete() {
    if (!confirmDeleteCat) return;
    const category = confirmDeleteCat;
    setErrorMessage('');
    setBusyId(category.id);
    try {
      await categoriesApi.remove(category.id);
      setConfirmDeleteCat(null);
      showToast({
        title: 'Category deleted',
        description: `"${category.name}" has been removed.`,
        tone: 'info',
      });
      await onChanged();
    } catch (err) {
      setConfirmDeleteCat(null);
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
    <>
      <div
        className="fixed inset-0 z-50 bg-primary/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
      >
        <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 shadow-[0_20px_48px_-12px_rgba(44,30,24,0.22)] space-y-5 max-h-[90vh] flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-accent-soft text-secondary label-sm mb-1">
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
              className="w-8 h-8 rounded-lg border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error body-sm font-medium"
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
              className="flex-1 h-10 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              required
            />
            <button
              type="submit"
              disabled={isCreating || !newName.trim()}
              className="h-10 px-4 rounded-xl bg-primary text-on-primary label-md font-medium hover:bg-primary-container disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isCreating ? 'Adding...' : 'Add'}</span>
            </button>
          </form>

          {/* Category List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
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
                    className="rounded-xl bg-surface-container-low border border-outline-variant/60 px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="flex-1 h-9 px-3 rounded-lg bg-surface-container-lowest border border-accent text-on-surface body-sm focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveEdit(category.id)}
                          className="h-8 px-3 rounded-lg bg-primary text-on-primary label-sm cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="h-8 px-2.5 rounded-lg text-on-surface-variant label-sm hover:text-on-surface cursor-pointer"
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
                            {count} {count === 1 ? 'product' : 'products'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(category)}
                            className="h-8 px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface label-sm hover:bg-accent-soft hover:text-secondary inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteCat(category)}
                            aria-label={`Delete ${category.name}`}
                            className="w-8 h-8 rounded-lg bg-error-container/70 text-error hover:bg-error-container disabled:opacity-50 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
              className="h-10 px-5 rounded-xl bg-primary text-on-primary label-md font-medium hover:bg-primary-container cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmDeleteCat)}
        title="Delete Category"
        description={`Are you sure you want to delete "${confirmDeleteCat?.name}"? Categories that still contain products cannot be deleted.`}
        confirmLabel="Delete Category"
        isBusy={Boolean(busyId)}
        onCancel={() => setConfirmDeleteCat(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
