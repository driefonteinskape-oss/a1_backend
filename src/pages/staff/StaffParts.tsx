import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { StaffLayout } from '../../components/StaffLayout';
import { LoadingState } from '../../components/feedback';
import { Modal } from '../../components/feedback';
import { FilterChip, Labeled, fieldClasses } from '../../components/fields';
import { Button, Card, EmptyState, Icon, StatusChip, cx } from '../../components/ui';
import { can, canSeePrices, type Part, type Role } from '../../lib/data';
import { centsToRandInput, formatRand, randToCents } from '../../lib/format';
import { useStore } from '../../lib/store';
import { api, ApiError } from '../../lib/api';
import { compressImage } from '../../lib/image';

const PAGE_SIZE = 8;

type SortKey = 'code' | 'description' | 'price';

interface PartForm {
  code: string;
  description: string;
  price: string;
  category: string;
  active: boolean;
  photoUrl?: string;
}

const emptyForm: PartForm = { code: '', description: '', price: '', category: '', active: true };

function parseCsv(text: string): { rows: Array<Record<string, string>>; errors: string[] } {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const rows: Array<Record<string, string>> = [];
  const errors: string[] = [];
  if (lines.length === 0) return { rows, errors: ['The file is empty.'] };

  const header = lines[0].toLowerCase();
  const hasHeader = header.includes('code') || header.includes('description');
  const body = hasHeader ? lines.slice(1) : lines;

  body.forEach((line, index) => {
    const cells = line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
    const lineNumber = index + (hasHeader ? 2 : 1);
    if (cells.length < 2) {
      errors.push(`Line ${lineNumber}: needs a code and a description.`);
      return;
    }
    const [code, description, price, category] = cells;
    if (!code) {
      errors.push(`Line ${lineNumber}: code is empty.`);
      return;
    }
    if (!description) {
      errors.push(`Line ${lineNumber}: description is empty.`);
      return;
    }
    if (price !== undefined && price !== '' && Number.isNaN(Number(price.replace(/[R\s]/g, '')))) {
      errors.push(`Line ${lineNumber}: price "${price}" is not a number.`);
      return;
    }
    rows.push({
      code,
      description,
      price: price ?? '0',
      category: category ?? 'Other',
    });
  });

  return { rows, errors };
}

export default function StaffParts() {
  const { state, dispatch } = useStore();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('code');
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Part | null>(null);
  const [form, setForm] = useState<PartForm>(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const canManage = can(state.role, 'parts-manage');
  const showPrices = canSeePrices(state.role);

  const setRole = (role: Role) => dispatch({ type: 'set-role', role });

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return state.parts
      .filter((part) => (showInactive ? true : part.active))
      .filter((part) =>
        term ? `${part.code} ${part.description} ${part.category}`.toLowerCase().includes(term) : true,
      )
      .sort((a, b) => {
        if (sort === 'price') return a.price - b.price;
        return String(a[sort]).localeCompare(String(b[sort]));
      });
  }, [state.parts, query, sort, showInactive]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [query, sort, showInactive]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (part: Part) => {
    setEditing(part);
    setForm({
      code: part.code,
      description: part.description,
      price: centsToRandInput(part.price),
      category: part.category,
      active: part.active,
      photoUrl: part.photoUrl,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setForm((current) => ({ ...current, photoUrl: compressed }));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not read that image.');
    }
  };

  const savePart = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!form.code.trim() || !form.description.trim()) {
      setFormError('A part needs a code and a description.');
      return;
    }
    if (form.price !== '' && Number.isNaN(Number(form.price))) {
      setFormError('Enter a valid price.');
      return;
    }
    setSaving(true);
    try {
      await api.savePart(
        {
          code: form.code,
          description: form.description,
          price: randToCents(form.price || '0'),
          category: form.category,
          active: form.active,
          photoUrl: form.photoUrl,
        },
        state.role,
      );
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      setFormOpen(false);
      dispatch({ type: 'reload' });
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Could not save the part.');
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (part: Part) => {
    try {
      await api.deactivatePart(part.code, state.role);
      dispatch({ type: 'reload' });
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Could not deactivate the part.');
    }
  };

  const importPreview = useMemo(() => parseCsv(importText), [importText]);

  const runImport = async () => {
    if (importPreview.rows.length === 0) return;
    setImporting(true);
    setImportError(null);
    try {
      await api.importParts(
        importPreview.rows.map((row) => ({
          code: row.code,
          description: row.description,
          price: randToCents(row.price),
          category: row.category,
        })),
        state.role,
      );
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      setImportOpen(false);
      setImportText('');
      dispatch({ type: 'reload' });
    } catch (error) {
      setImportError(error instanceof ApiError ? error.message : 'Could not import the file.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <div className="flex flex-col">
          <h1 className="font-headline text-headline-lg text-on-surface">Parts database</h1>
          <p className="text-body-md text-on-surface-variant">
            {canManage ? 'Search, add, edit and deactivate parts.' : 'Search and view parts. Prices are hidden for your role.'}
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setImportOpen(true)}>
              <Icon name="upload_file" className="text-[18px]" />
              Import CSV
            </Button>
            <Button onClick={openAdd}>
              <Icon name="add" className="text-[18px]" />
              Add part
            </Button>
          </div>
        )}
      </header>

      <main className="flex flex-1 flex-col gap-3 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex min-w-[220px] flex-1 items-center">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 text-[20px] text-on-surface-variant"
            />
            <input
              type="search"
              aria-label="Search parts"
              placeholder="Search code, description or category"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={cx(fieldClasses, 'pl-10')}
            />
          </div>
          <label className="flex items-center gap-2 text-label-sm text-on-surface">
            Sort
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="min-h-[44px] rounded border border-outline bg-surface-container-lowest px-2 text-label-sm text-on-surface"
            >
              <option value="code">Code</option>
              <option value="description">Description</option>
              <option value="price">Price</option>
            </select>
          </label>
          <FilterChip active={showInactive} onClick={() => setShowInactive((value) => !value)}>
            <Icon name="visibility" className="mr-1 text-[16px]" />
            Show inactive
          </FilterChip>
        </div>

        {formError && !formOpen && (
          <p role="alert" className="rounded border border-status-overdue bg-status-overdue-container p-3 text-body-md text-on-overdue-container">
            {formError}
          </p>
        )}

        {state.loading ? (
          <LoadingState label="Loading parts" />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="inventory_2"
            title="No parts match"
            body={query ? 'Clear the search or show inactive parts.' : 'Add the first part to the database.'}
          >
            {canManage && !query && (
              <Button variant="secondary" onClick={openAdd}>
                Add part
              </Button>
            )}
          </EmptyState>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead className="bg-surface-container-low">
                <tr className="text-label-sm text-on-surface-variant">
                  <th scope="col" className="px-3 py-3 font-bold">Photo</th>
                  <th scope="col" className="px-3 py-3 font-bold">Code</th>
                  <th scope="col" className="px-3 py-3 font-bold">Description</th>
                  <th scope="col" className="px-3 py-3 font-bold">Category</th>
                  {showPrices && <th scope="col" className="px-3 py-3 text-right font-bold">Price</th>}
                  <th scope="col" className="px-3 py-3 font-bold">Active</th>
                  {canManage && <th scope="col" className="px-3 py-3 text-right font-bold">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visible.map((part) => (
                  <tr key={part.code} className="border-t border-outline-variant/70">
                    <td className="px-3 py-2">
                      <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded border border-outline-variant bg-surface-container-low">
                        {part.photoUrl ? (
                          <img src={part.photoUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Icon name="photo_camera" className="text-[18px] text-on-surface-variant" />
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 font-mono text-mono-sm text-on-surface">{part.code}</td>
                    <td className="px-3 py-2 text-body-md text-on-surface">{part.description}</td>
                    <td className="px-3 py-2 text-body-md text-on-surface-variant">{part.category}</td>
                    {showPrices && (
                      <td className="px-3 py-2 text-right font-mono text-mono-md tabular-nums text-on-surface">
                        {formatRand(part.price)}
                      </td>
                    )}
                    <td className="px-3 py-2">
                      <StatusChip
                        tone={part.active ? 'done' : 'neutral'}
                        icon={part.active ? 'check_circle' : 'block'}
                        label={part.active ? 'Active' : 'Inactive'}
                      />
                    </td>
                    {canManage && (
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(part)}
                            className="text-label-sm text-primary underline"
                          >
                            Edit
                          </button>
                          {part.active && (
                            <button
                              type="button"
                              onClick={() => void deactivate(part)}
                              className="text-label-sm text-status-overdue underline"
                            >
                              Deactivate
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-label-sm text-on-surface-variant">
              Page {currentPage} of {pageCount} · {filtered.length} parts
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="min-h-[36px] px-3 text-label-sm"
                disabled={currentPage === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                <Icon name="chevron_left" className="text-[18px]" />
                Previous
              </Button>
              <Button
                variant="secondary"
                className="min-h-[36px] px-3 text-label-sm"
                disabled={currentPage === pageCount}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              >
                Next
                <Icon name="chevron_right" className="text-[18px]" />
              </Button>
            </div>
          </div>
        )}
      </main>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.code}` : 'Add part'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="part-form" disabled={saving}>
              {saving ? 'Saving…' : 'Save part'}
            </Button>
          </>
        }
      >
        <form id="part-form" onSubmit={savePart} className="flex flex-col gap-3" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Labeled label="Code" htmlFor="part-code">
              <input
                id="part-code"
                value={form.code}
                onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))}
                className={cx(fieldClasses, 'font-mono uppercase')}
                disabled={Boolean(editing)}
                required
              />
            </Labeled>
            <Labeled label="Category" htmlFor="part-category">
              <input
                id="part-category"
                value={form.category}
                onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                className={fieldClasses}
                placeholder="Brakes"
              />
            </Labeled>
          </div>
          <Labeled label="Description" htmlFor="part-description">
            <input
              id="part-description"
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              className={fieldClasses}
              required
            />
          </Labeled>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Labeled label="Price (R)" htmlFor="part-price">
              <input
                id="part-price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
                className={cx(fieldClasses, 'font-mono tabular-nums')}
                placeholder="0.00"
              />
            </Labeled>
            <label className="flex items-end gap-2 pb-2 text-label-lg text-on-surface">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                className="h-4 w-4 accent-primary"
              />
              Active part
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-label-lg text-on-surface">Photo</span>
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded border border-outline-variant bg-surface-container-low">
                {form.photoUrl ? (
                  <img src={form.photoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Icon name="photo_camera" className="text-[22px] text-on-surface-variant" />
                )}
              </div>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded border border-outline-variant px-3 text-label-lg text-on-surface hover:bg-surface-container-low">
                <Icon name="upload" className="text-[18px]" />
                {form.photoUrl ? 'Change photo' : 'Add photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => void uploadPhoto(event.target.files?.[0])}
                />
              </label>
              {form.photoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, photoUrl: undefined }))}
                  className="text-label-sm text-on-surface-variant underline"
                >
                  Remove
                </button>
              )}
            </div>
            <span className="text-label-sm text-on-surface-variant">
              The photo is compressed in the browser before upload.
            </span>
          </div>

          {formError && (
            <p role="alert" className="rounded border border-status-overdue bg-status-overdue-container p-3 text-body-md text-on-overdue-container">
              {formError}
            </p>
          )}
        </form>
      </Modal>

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import parts from CSV"
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void runImport()}
              disabled={importing || importPreview.rows.length === 0 || importPreview.errors.length > 0}
            >
              {importing ? 'Importing…' : `Import ${importPreview.rows.length} parts`}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-body-md text-on-surface-variant">
            One part per line: code, description, price, category. A header row is allowed.
          </p>
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 self-start rounded border border-outline-variant px-3 text-label-lg text-on-surface hover:bg-surface-container-low">
            <Icon name="upload_file" className="text-[18px]" />
            Choose CSV file
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void file.text().then((text) => {
                  setImportText(text);
                  setImportError(null);
                });
              }}
            />
          </label>
          <Labeled label="Or paste CSV" htmlFor="csv-text">
            <textarea
              id="csv-text"
              rows={5}
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder="BP-2214,Front brake pads (set),1250.00,Brakes"
              className={cx(fieldClasses, 'py-2 font-mono text-mono-sm')}
            />
          </Labeled>

          {importPreview.errors.length > 0 && (
            <div role="alert" className="rounded border border-status-overdue bg-status-overdue-container p-3">
              <p className="text-label-lg text-on-overdue-container">Fix these lines first:</p>
              <ul className="mt-1 list-disc pl-5 text-body-md text-on-overdue-container">
                {importPreview.errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {importPreview.rows.length > 0 && (
            <div className="overflow-x-auto rounded border border-outline-variant">
              <table className="w-full min-w-[420px] text-left text-body-md">
                <thead className="bg-surface-container-low text-label-sm text-on-surface-variant">
                  <tr>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2">Category</th>
                  </tr>
                </thead>
                <tbody>
                  {importPreview.rows.map((row) => (
                    <tr key={row.code} className="border-t border-outline-variant/70">
                      <td className="px-3 py-1.5 font-mono text-mono-sm">{row.code}</td>
                      <td className="px-3 py-1.5">{row.description}</td>
                      <td className="px-3 py-1.5 text-right font-mono tabular-nums">
                        {formatRand(randToCents(row.price))}
                      </td>
                      <td className="px-3 py-1.5">{row.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {importError && (
            <p role="alert" className="rounded border border-status-overdue bg-status-overdue-container p-3 text-body-md text-on-overdue-container">
              {importError}
            </p>
          )}
        </div>
      </Modal>
    </StaffLayout>
  );
}
