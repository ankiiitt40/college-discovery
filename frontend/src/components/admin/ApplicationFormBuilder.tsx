'use client';

import React, { useState, useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Plus,
  Trash2,
  Save,
  Send,
  Loader2,
  Sliders,
  Eye,
  CheckCircle2,
  GitBranch,
} from 'lucide-react';
import {
  ApplicationFormTemplate,
  FormFieldSchema,
  FormFieldType,
  FormSchemaDefinition,
} from '@shared/types/application.types';
import { authFetch } from '@/lib/authFetch';
import { useToast } from '@/components/Toast';

const FIELD_PALETTE: { type: FormFieldType; label: string }[] = [
  { type: 'short_text', label: '+ Short Text' },
  { type: 'long_text', label: '+ Long Text' },
  { type: 'email', label: '+ Email' },
  { type: 'phone', label: '+ Phone' },
  { type: 'number', label: '+ Number' },
  { type: 'percentage', label: '+ Percentage' },
  { type: 'percentile', label: '+ Percentile' },
  { type: 'select', label: '+ Dropdown' },
  { type: 'radio', label: '+ Radio Buttons' },
  { type: 'date', label: '+ Date' },
  { type: 'info', label: '+ Info Block' },
];

function SortableFieldRow({
  field,
  isSelected,
  onSelect,
  onRemove,
}: {
  field: FormFieldSchema;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: field.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
        isSelected
          ? 'bg-[#E4EDE6]/70 border-[#123C35] shadow-xs'
          : 'bg-white border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="text-gray-400 hover:text-gray-700 cursor-grab active:cursor-grabbing p-1"
          aria-label="Drag to reorder"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-gray-900 truncate">{field.label}</span>
            {field.required && <span className="text-red-600 text-xs font-bold">*</span>}
          </div>
          <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
            <span className="px-1.5 py-0.5 rounded bg-gray-100 font-mono">{field.type}</span>
            <span>Step {field.step}</span>
            {field.condition && (
              <span className="inline-flex items-center gap-0.5 text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-semibold">
                <GitBranch className="w-2.5 h-2.5" />
                Conditional
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
        aria-label="Remove field"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ApplicationFormBuilder({
  templates,
  onSaved,
}: {
  templates: ApplicationFormTemplate[];
  onSaved: () => void;
}) {
  const { success, error } = useToast();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || 'new');
  const activeTpl = templates.find((t) => t.id === selectedTemplateId);

  const [name, setName] = useState(activeTpl?.name || 'Custom College Application Form');
  const [heading, setHeading] = useState(activeTpl?.heading || 'Direct Admission Application');
  const [successMessage, setSuccessMessage] = useState(
    activeTpl?.success_message || 'Your application has been submitted to The Top Percentile admissions desk.'
  );
  const [consentTtpText, setConsentTtpText] = useState(
    activeTpl?.consent_ttp_text ||
      'I authorize The Top Percentile (TTP) to process my application details and coordinate admissions guidance.'
  );
  const [consentPartnerText, setConsentPartnerText] = useState(
    activeTpl?.consent_partner_text ||
      'I authorize TTP to share my application profile with the selected college / authorized admission partner.'
  );

  const [fields, setFields] = useState<FormFieldSchema[]>(
    activeTpl?.latest_version?.schema_json?.fields || []
  );
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(fields[0]?.id || null);

  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleLoadTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    if (tplId === 'new') {
      setName('New Dynamic Application Form');
      setHeading('College Admission Application');
      setFields([]);
      setSelectedFieldId(null);
      return;
    }
    const found = templates.find((t) => t.id === tplId);
    if (found) {
      setName(found.name);
      setHeading(found.heading);
      setSuccessMessage(found.success_message);
      setConsentTtpText(found.consent_ttp_text);
      setConsentPartnerText(found.consent_partner_text);
      const loadedFields = found.latest_version?.schema_json?.fields || [];
      setFields(loadedFields);
      setSelectedFieldId(loadedFields[0]?.id || null);
    }
  };

  const handleAddField = (type: FormFieldType) => {
    const id = `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newField: FormFieldSchema = {
      id,
      key: `custom_${type}_${fields.length + 1}`,
      type,
      label: `New ${type.replace('_', ' ')} field`,
      placeholder: 'Enter value...',
      required: false,
      step: 2,
      options: type === 'select' || type === 'radio' ? ['Option A', 'Option B'] : undefined,
    };
    setFields((prev) => [...prev, newField]);
    setSelectedFieldId(id);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setFields((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const selectedField = fields.find((f) => f.id === selectedFieldId) || null;

  const updateSelectedField = (updates: Partial<FormFieldSchema>) => {
    if (!selectedFieldId) return;
    setFields((prev) => prev.map((f) => (f.id === selectedFieldId ? { ...f, ...updates } : f)));
  };

  const handleSave = async (publish: boolean) => {
    if (!name.trim() || isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    const schema_json: FormSchemaDefinition = {
      steps: [
        { stepNumber: 1, title: 'Personal Details' },
        { stepNumber: 2, title: 'Academic & Entrance Exams' },
        { stepNumber: 3, title: 'Preferences & Consent' },
      ],
      fields,
    };

    try {
      const res = await authFetch('/api/admin/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: `form_${selectedTemplateId}_${publish ? 'pub' : 'draft'}_${Date.now()}`,
          id: selectedTemplateId === 'new' || selectedTemplateId.startsWith('preset-') ? undefined : selectedTemplateId,
          name: name.trim(),
          heading: heading.trim(),
          success_message: successMessage,
          consent_ttp_text: consentTtpText,
          consent_partner_text: consentPartnerText,
          schema_json,
          publish,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        error(data.error || 'Failed to save form template.');
        return;
      }
      success(
        publish
          ? `Published "${name}" (Version ${data.version?.version_number || 1})`
          : `Saved draft "${name}"`
      );
      if (data.template?.id) setSelectedTemplateId(data.template.id);
      onSaved();
    } catch (err: any) {
      error(err.message || 'Network error saving form.');
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Form Meta Controls */}
      <div className="bg-white rounded-3xl border border-gray-200 p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <select
            value={selectedTemplateId}
            onChange={(e) => handleLoadTemplate(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-[#FAF8F5]"
          >
            <option value="new">+ Create New Form Template</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (v{t.latest_version?.version_number || 1} • {t.status})
              </option>
            ))}
          </select>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Form Template Name"
            className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold min-w-[220px]"
          />

          <input
            type="text"
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="Student Drawer Heading"
            className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs min-w-[200px]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave(false)}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave(true)}
            className="px-4 py-2 rounded-xl bg-[#123C35] hover:bg-[#1B544B] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60 shadow-xs"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5 text-[#D9F36D]" />}
            <span>Publish New Version</span>
          </button>
        </div>
      </div>

      {/* 3-Column Builder Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Field Palette */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-gray-200 p-4 space-y-3">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block">
            Available Fields (Click to Add)
          </span>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
            {FIELD_PALETTE.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => handleAddField(item.type)}
                className="px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#E4EDE6] border border-[#E2DDD2] text-left text-xs font-bold text-[#123C35] transition-colors flex items-center justify-between"
              >
                <span>{item.label}</span>
                <Plus className="w-3.5 h-3.5 opacity-60" />
              </button>
            ))}
          </div>
        </div>

        {/* Column 2: Drag & Drop Preview Canvas */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <span className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-[#123C35]" />
              <span>Form Fields ({fields.length})</span>
            </span>
            <span className="text-[10px] text-gray-400">Drag handle to reorder</span>
          </div>

          <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-[11px] text-gray-600">
            <strong>Step 1 (Always Included):</strong> Full Name, Mobile Number (+91), Email Address, City & State (Auto-prefilled for logged-in students).
          </div>

          {fields.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-400 border-2 border-dashed border-gray-200 rounded-2xl">
              Click fields on the left to add dynamic questions to Step 2 & Step 3.
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-2.5">
                  {fields.map((field) => (
                    <SortableFieldRow
                      key={field.id}
                      field={field}
                      isSelected={field.id === selectedFieldId}
                      onSelect={() => setSelectedFieldId(field.id)}
                      onRemove={() => {
                        setFields((prev) => prev.filter((f) => f.id !== field.id));
                        if (selectedFieldId === field.id) setSelectedFieldId(null);
                      }}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>

        {/* Column 3: Field Properties & Conditional Logic */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-200 p-5 space-y-4">
          <div className="flex items-center gap-1.5 pb-2 border-b border-gray-100">
            <Sliders className="w-4 h-4 text-[#123C35]" />
            <span className="text-xs font-extrabold text-gray-900">Field Settings & Logic</span>
          </div>

          {selectedField ? (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Field Label</label>
                <input
                  type="text"
                  value={selectedField.label}
                  onChange={(e) => updateSelectedField({ label: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Stable Key</label>
                  <input
                    type="text"
                    value={selectedField.key}
                    onChange={(e) => updateSelectedField({ key: e.target.value.replace(/\s+/g, '_').toLowerCase() })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Form Step</label>
                  <select
                    value={selectedField.step}
                    onChange={(e) => updateSelectedField({ step: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                  >
                    <option value={2}>Step 2 (Academics/Exams)</option>
                    <option value={3}>Step 3 (Preferences)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Placeholder</label>
                <input
                  type="text"
                  value={selectedField.placeholder || ''}
                  onChange={(e) => updateSelectedField({ placeholder: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                />
              </div>

              {(selectedField.type === 'select' || selectedField.type === 'radio') && (
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Options (comma-separated)</label>
                  <textarea
                    rows={2}
                    value={(selectedField.options || []).join(', ')}
                    onChange={(e) =>
                      updateSelectedField({
                        options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 pt-1 font-bold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedField.required}
                  onChange={(e) => updateSelectedField({ required: e.target.checked })}
                />
                <span>Mandatory Required Field</span>
              </label>

              {/* Conditional Logic Section */}
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <span className="text-[10px] font-extrabold uppercase text-amber-700 flex items-center gap-1">
                  <GitBranch className="w-3 h-3" />
                  Conditional Visibility
                </span>
                <select
                  value={selectedField.condition?.dependsOnFieldKey || ''}
                  onChange={(e) => {
                    const key = e.target.value;
                    if (!key) {
                      updateSelectedField({ condition: null });
                    } else {
                      updateSelectedField({
                        condition: {
                          dependsOnFieldKey: key,
                          operator: 'equals',
                          value: selectedField.condition?.value || 'Yes',
                        },
                      });
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                >
                  <option value="">Always Visible</option>
                  {fields
                    .filter((f) => f.id !== selectedField.id)
                    .map((f) => (
                      <option key={f.id} value={f.key}>
                        Only show when &quot;{f.label}&quot; equals...
                      </option>
                    ))}
                </select>

                {selectedField.condition && (
                  <input
                    type="text"
                    value={selectedField.condition.value}
                    placeholder="Expected trigger value (e.g. CAT or Yes)"
                    onChange={(e) =>
                      updateSelectedField({
                        condition: { ...selectedField.condition!, value: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-amber-200 bg-amber-50/40 rounded-xl"
                  />
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-8 text-center">Select a field from the center preview to configure its properties.</p>
          )}
        </div>
      </div>
    </div>
  );
}
