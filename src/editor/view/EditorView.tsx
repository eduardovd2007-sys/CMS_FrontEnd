import { useState } from 'react';
import '@editor/view/editor.css';
import type {
  CmsElementoSeccion,
  ManagedCmsSite,
} from '@core/model/app.model';
import { sitesRegistryService } from '@core/service/sites-registry.service';
import { targetToKey, useEditorViewModel } from '@editor/viewmodel/useEditorViewModel';
import { BlogSiteEditor } from '@editor/view/BlogSiteEditor';
import { EditorPane } from '@editor/view/EditorPane';
import { PreviewPane } from '@editor/view/PreviewPane';
import { InspectorSidebar } from '@editor/view/InspectorSidebar';
import { ExportModal } from '@editor/view/ExportModal';
import {
  IconExternalLink,
  IconFileEdit,
  IconPlus,
  IconRefresh,
  IconThemeContrast,
  IconTrash,
} from '@shared/view/SvgIcons';

interface EditorViewProps {
  token: string;
  activeSite: ManagedCmsSite;
  onOpenAddSite: () => void;
  onToggleTheme: () => void;
  onNotify: (text: string) => void;
  onUnauthorized: (msg: string) => void;
}

const STATUS_LABELS = {
  draft: 'Borrador',
  review: 'En revisión',
  published: 'Publicado',
} as const;

export function EditorView({
  token,
  activeSite,
  onOpenAddSite,
  onToggleTheme,
  onNotify,
  onUnauthorized,
}: EditorViewProps) {
  if (activeSite.driver === 'blog') {
    return (
      <BlogSiteEditor
        token={token}
        activeSite={activeSite}
        onOpenAddSite={onOpenAddSite}
        onToggleTheme={onToggleTheme}
        onNotify={onNotify}
        onUnauthorized={onUnauthorized}
      />
    );
  }

  return (
    <LandingSiteEditor
      token={token}
      activeSite={activeSite}
      onOpenAddSite={onOpenAddSite}
      onToggleTheme={onToggleTheme}
      onNotify={onNotify}
      onUnauthorized={onUnauthorized}
    />
  );
}

function LandingSiteEditor({
  token,
  activeSite,
  onOpenAddSite,
  onToggleTheme,
  onNotify,
  onUnauthorized,
}: EditorViewProps) {
  const vm = useEditorViewModel(onNotify, token, activeSite, onUnauthorized);
  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [itemDraft, setItemDraft] = useState<Partial<CmsElementoSeccion>>({
    titulo: '',
    subtitulo: '',
    descripcion: '',
    badge_extra: '',
    imagen_url: '',
    video_url: '',
    enlace_url: '',
    enlace_texto: '',
    orden: 1,
    activo: true,
  });

  const activeCustomSection =
    vm.activeTarget.kind === 'seccion-custom'
      ? vm.backendSeccionesCustom.find((sc) => sc.id === (vm.activeTarget as { id: number }).id) ||
        null
      : null;

  const handleUploadImageSlotFile = async (blockId: string, imageId: string, file: File) => {
    const uploadedUrl = await vm.uploadMediaAsset(file);
    vm.updateImageSlot(blockId, imageId, (slot) => ({ ...slot, url: uploadedUrl }));
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-icon" style={{ background: activeSite.color }}>
              <IconFileEdit size={15} />
            </div>
            <span>EDITOR · {activeSite.name.toUpperCase()}</span>
          </div>

          <select
            className="control-select"
            value={targetToKey(vm.activeTarget)}
            data-tooltip="Elige cualquier Proyecto, Sección, Dominio, Contacto, Sección Personalizada o Post"
            onChange={(e) => vm.selectTargetByKey(e.target.value)}
          >
            <optgroup label="CREAR NUEVO EN LA LANDING">
              <option value="new-proyecto">+ Nuevo Proyecto (#proyectos)</option>
              <option value="new-seccion-custom">+ Nueva Sección Personalizada</option>
              <option value="new-archivo">+ Nuevo Dominio (#archivo)</option>
              <option value="new-contacto">+ Nuevo Enlace (#contacto)</option>
              <option value="new-post">+ Nuevo Artículo de Blog</option>
            </optgroup>
            <optgroup label="PROYECTOS (#proyectos)">
              {vm.backendProyectos.map((p) => (
                <option key={`proyecto:${p.id}`} value={`proyecto:${p.id}`}>
                  {p.es_destacado ? '★ ' : ''}[PROYECTO] {p.titulo} ({p.activo ? 'ACTIVO' : 'OCULTO'})
                </option>
              ))}
            </optgroup>
            <optgroup label="SECCIONES LANDING (Hero / Manifiesto)">
              {vm.backendSecciones.map((s) => (
                <option key={`seccion:${s.id}`} value={`seccion:${s.id}`}>
                  [SECCIÓN] {s.clave_seccion.toUpperCase()} — {s.titulo}
                </option>
              ))}
            </optgroup>
            <optgroup label="SECCIONES PERSONALIZADAS (+ Multimedia)">
              {vm.backendSeccionesCustom.map((sc) => (
                <option key={`seccion-custom:${sc.id}`} value={`seccion-custom:${sc.id}`}>
                  [CUSTOM {sc.numero_etiqueta}] {sc.titulo} ({sc.items.length} items)
                </option>
              ))}
            </optgroup>
            <optgroup label="ARCHIVO INGENIERÍA (#archivo)">
              {vm.backendArchivo.map((a) => (
                <option key={`archivo:${a.id}`} value={`archivo:${a.id}`}>
                  [ARCHIVO] {a.dominio} ({a.activo ? 'ACTIVO' : 'OCULTO'})
                </option>
              ))}
            </optgroup>
            <optgroup label="ENLACES CONTACTO (#contacto)">
              {vm.backendContacto.map((c) => (
                <option key={`contacto:${c.id}`} value={`contacto:${c.id}`}>
                  [CONTACTO] {c.titulo} ({c.activo ? 'ACTIVO' : 'OCULTO'})
                </option>
              ))}
            </optgroup>
            <optgroup label="ARTÍCULOS DE BLOG">
              {vm.backendPosts.map((p) => (
                <option key={`post:${p.id}`} value={`post:${p.id}`}>
                  [BLOG #{p.id}] {p.titulo} ({p.estado})
                </option>
              ))}
            </optgroup>
          </select>

          <button
            type="button"
            className="btn btn-sm"
            data-tooltip="Agregar un nuevo sitio web (Landing o Blog) al CMS"
            onClick={onOpenAddSite}
          >
            <IconPlus size={12} />
            <span>+ Sitio</span>
          </button>

          <button
            type="button"
            className="btn btn-icon btn-sm"
            data-tooltip="Recargar artículos desde SQLite"
            onClick={() => void vm.loadBackendPosts()}
          >
            <IconRefresh size={13} />
          </button>

          <button
            type="button"
            className="status-pill"
            data-status={vm.doc.status}
            data-tooltip="Cambia rápidamente el estado entre Borrador, En revisión y Publicado"
            onClick={vm.cycleStatus}
          >
            <span className="status-dot" />
            <span>{STATUS_LABELS[vm.doc.status]}</span>
          </button>

          <span className="save-indicator">{vm.saveLabel}</span>
        </div>

        <div>
          <div className="segmented">
            <button
              type="button"
              className={vm.viewMode === 'split' ? 'active' : ''}
              data-tooltip="Muestra la vista de diseño a la izquierda y la vista previa en vivo a la derecha"
              onClick={() => vm.setViewMode('split')}
            >
              Dividida
            </button>
            <button
              type="button"
              className={vm.viewMode === 'preview' ? 'active' : ''}
              data-tooltip="Muestra únicamente la vista previa con selector de ancho y alto de pantalla"
              onClick={() => vm.setViewMode('preview')}
            >
              Vista Previa
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <span className="stats-chip">
            {vm.stats.words} palabras · {vm.stats.readTime} min
          </span>
          <button
            type="button"
            className="btn btn-icon"
            data-tooltip="Alterna entre tema claro y tema oscuro"
            onClick={onToggleTheme}
          >
            <IconThemeContrast size={15} />
          </button>
          <button
            type="button"
            className="btn"
            data-tooltip="Abre el exportador para copiar o descargar en Markdown o JSON"
            onClick={() => vm.setExportModalOpen(true)}
          >
            Exportar
          </button>
          <button
            type="button"
            className="btn"
            data-tooltip="Muestra u oculta el panel lateral derecho de configuración"
            onClick={() => vm.setSidebarCollapsed((prev) => !prev)}
          >
            {vm.sidebarCollapsed ? 'Mostrar panel' : 'Ocultar panel'}
          </button>
          {(vm.activeTarget.kind === 'proyecto' ||
            vm.activeTarget.kind === 'archivo' ||
            vm.activeTarget.kind === 'contacto' ||
            vm.activeTarget.kind === 'seccion-custom' ||
            vm.activeTarget.kind === 'post') && (
            <button
              type="button"
              className="btn btn-danger-ghost"
              disabled={vm.savingToBackend}
              data-tooltip="Elimina u oculta este elemento en SQLite"
              onClick={() => {
                if (window.confirm(`¿Eliminar / ocultar "${vm.doc.title || 'este elemento'}"?`)) {
                  void vm.deleteCurrentTarget();
                }
              }}
            >
              <IconTrash size={14} />
              <span>Eliminar</span>
            </button>
          )}
          <a
            href={sitesRegistryService.resolvePublicUrl(activeSite)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
            data-tooltip={`Abre ${activeSite.domain} en otra pestaña`}
          >
            <span>Ver {activeSite.domain}</span>
            <IconExternalLink size={13} />
          </a>
          <button
            type="button"
            className="btn"
            disabled={vm.savingToBackend}
            data-tooltip="Guarda los cambios en SQLite vía API REST"
            onClick={() => void vm.saveToBackend(false)}
          >
            {vm.savingToBackend ? 'Guardando...' : 'Guardar en BD'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={vm.savingToBackend}
            data-tooltip="Publica / activa este elemento directamente en tu Landing (API REST)"
            onClick={vm.publishPost}
          >
            Publicar
          </button>
        </div>
      </header>

      <main
        className={`workspace ${vm.sidebarCollapsed ? 'sidebar-collapsed' : ''}`}
        data-view={vm.viewMode}
      >
        <div className="panes" style={{ position: 'relative' }}>
          <EditorPane
            doc={vm.doc}
            focusedBlockId={vm.focusedBlockId}
            draggedBlockId={vm.draggedBlockId}
            dropHint={vm.dropHint}
            onFocusHandled={() => vm.setFocusedBlockId(null)}
            onUpdateDoc={vm.updateDoc}
            onSetCoverUrl={vm.setCoverImageUrl}
            onUploadCoverFile={vm.uploadCoverFile}
            onClearCoverImage={vm.clearCoverImage}
            onDeleteCoverSection={vm.deleteCoverSection}
            onRestoreCoverSection={vm.restoreCoverSection}
            onAddBlock={vm.addBlock}
            onUpdateBlock={vm.updateBlock}
            onMoveBlock={vm.moveBlock}
            onDuplicateBlock={vm.duplicateBlock}
            onDeleteBlock={vm.deleteBlock}
            onSetDraggedBlockId={vm.setDraggedBlockId}
            onSetDropHint={vm.setDropHint}
            onReorderByDrop={vm.reorderBlockByDrop}
            onAddImageSlot={vm.addImageSlot}
            onUpdateImageSlot={vm.updateImageSlot}
            onRemoveImageSlot={vm.removeImageSlot}
            onUploadImageFile={handleUploadImageSlotFile}
            onNotify={onNotify}
          />

          <PreviewPane
            doc={vm.doc}
            targetKind={vm.activeTarget.kind}
            restBase={activeSite.apiBaseUrl}
            publicUrl={sitesRegistryService.resolvePublicUrl(activeSite)}
            customSectionItems={activeCustomSection?.items || []}
            stats={vm.stats}
            headings={vm.headings}
            viewMode={vm.viewMode}
            vpPreset={vm.vpPreset}
            vpWidth={vm.vpWidth}
            vpHeight={vm.vpHeight}
            onVpPresetChange={vm.applyVpPreset}
            onVpWidthChange={vm.setVpWidth}
            onVpHeightChange={vm.setVpHeight}
            onVpReset={vm.resetVpPreset}
            onUpdateDoc={vm.updateDoc}
            onUpdateBlock={vm.updateBlock}
            onUpdateImageSlot={vm.updateImageSlot}
            onNotify={onNotify}
          />

          {activeCustomSection && (
            <section className="custom-section-items-dock">
              <div className="custom-section-dock-head">
                <strong>
                  // ELEMENTOS DE SECCIÓN [{activeCustomSection.numero_etiqueta}] ·{' '}
                  {activeCustomSection.titulo} ({activeCustomSection.items.length})
                </strong>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    setEditingItemId(null);
                    setItemDraft({
                      titulo: '',
                      subtitulo: '',
                      descripcion: '',
                      badge_extra: '',
                      imagen_url: '',
                      video_url: '',
                      enlace_url: '',
                      enlace_texto: '',
                      orden: activeCustomSection.items.length + 1,
                      activo: true,
                    });
                    setItemFormOpen((prev) => !prev || editingItemId !== null);
                  }}
                >
                  <IconPlus size={12} />
                  <span>{itemFormOpen && !editingItemId ? 'Cerrar formulario' : 'Agregar Elemento'}</span>
                </button>
              </div>

              {itemFormOpen && (
                <form
                  className="custom-item-inline-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!itemDraft.titulo?.trim()) return;
                    void vm.saveCustomSectionItem(activeCustomSection.id, editingItemId, {
                      ...itemDraft,
                      titulo: itemDraft.titulo.trim(),
                    });
                    setItemFormOpen(false);
                    setEditingItemId(null);
                  }}
                >
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="Título *"
                    value={itemDraft.titulo || ''}
                    onChange={(e) => setItemDraft((d) => ({ ...d, titulo: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Subtítulo"
                    value={itemDraft.subtitulo || ''}
                    onChange={(e) => setItemDraft((d) => ({ ...d, subtitulo: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Badge extra"
                    value={itemDraft.badge_extra || ''}
                    onChange={(e) => setItemDraft((d) => ({ ...d, badge_extra: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Descripción breve"
                    value={itemDraft.descripcion || ''}
                    onChange={(e) => setItemDraft((d) => ({ ...d, descripcion: e.target.value }))}
                  />
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Imagen URL"
                      value={itemDraft.imagen_url || ''}
                      onChange={(e) => setItemDraft((d) => ({ ...d, imagen_url: e.target.value }))}
                    />
                    <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                      Subir
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void vm.uploadMediaAsset(file).then((url) =>
                              setItemDraft((d) => ({ ...d, imagen_url: url })),
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Enlace URL"
                    value={itemDraft.enlace_url || ''}
                    onChange={(e) => setItemDraft((d) => ({ ...d, enlace_url: e.target.value }))}
                  />
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="submit" className="btn btn-sm btn-primary" disabled={vm.savingToBackend}>
                      {editingItemId ? 'Actualizar' : 'Crear'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setItemFormOpen(false);
                        setEditingItemId(null);
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              <div className="custom-dock-items-strip">
                {activeCustomSection.items.map((item) => (
                  <div key={item.id} className="custom-dock-chip">
                    <div>
                      <strong>{item.titulo}</strong>
                      {item.subtitulo && <span> · {item.subtitulo}</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setEditingItemId(item.id);
                          setItemDraft({ ...item });
                          setItemFormOpen(true);
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger-ghost"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar "${item.titulo}"?`)) {
                            void vm.deleteCustomSectionItem(item.id);
                          }
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
                {activeCustomSection.items.length === 0 && (
                  <span className="muted" style={{ fontSize: '12px' }}>
                    Esta sección aún no tiene tarjetas/elementos. Usa "+ Agregar Elemento".
                  </span>
                )}
              </div>
            </section>
          )}
        </div>

        <InspectorSidebar
          doc={vm.doc}
          targetKind={vm.activeTarget.kind}
          stats={vm.stats}
          headings={vm.headings}
          sidebarTab={vm.sidebarTab}
          allProseFonts={vm.allProseFonts}
          allCodeFonts={vm.allCodeFonts}
          onTabChange={vm.setSidebarTab}
          onCloseSidebar={() => vm.setSidebarCollapsed(true)}
          onUpdateDoc={vm.updateDoc}
          onAddTag={vm.addTag}
          onRemoveTag={vm.removeTag}
          onNewBlankPost={vm.createNewBlankPost}
          onResetSamplePost={vm.resetSamplePost}
          onUpdateTypography={vm.updateTypography}
          onImportGoogleFont={vm.importGoogleFont}
          onImportLocalFontFile={vm.importLocalFontFile}
          onRemoveCustomFont={vm.removeCustomFont}
          onJumpToBlock={(blockId) => vm.setFocusedBlockId(blockId)}
        />
      </main>

      <ExportModal
        isOpen={vm.exportModalOpen}
        exportMode={vm.exportMode}
        exportContent={vm.exportContent}
        onModeChange={vm.setExportMode}
        onCopy={vm.copyExport}
        onDownload={vm.downloadExport}
        onClose={() => vm.setExportModalOpen(false)}
      />
    </>
  );
}
