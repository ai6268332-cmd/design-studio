import { useEffect, useRef, useState } from "react";
import { Canvas, Rect, Circle, Triangle, Textbox, FabricImage, Line } from "fabric";
import {
  Sun, Moon, MousePointer2, Type, Square, Circle as CircleIcon, Triangle as TriangleIcon,
  ImagePlus, Download, Trash2, Copy, Layers, ChevronDown, Plus, Minus, Upload,
  Undo2, Redo2, AlignCenter, Sparkles, Search, PanelLeftClose, Settings2
} from "lucide-react";

const starterTemplates = [
  { name: "Instagram Post", size: "1080 × 1080", w: 1080, h: 1080, color: "#f5e7d8", tag: "Social" },
  { name: "Etsy Listing", size: "2000 × 2000", w: 2000, h: 2000, color: "#f0e8dc", tag: "E-commerce" },
  { name: "Pinterest Pin", size: "1000 × 1500", w: 1000, h: 1500, color: "#f5e2e5", tag: "Social" },
  { name: "YouTube Thumbnail", size: "1280 × 720", w: 1280, h: 720, color: "#e3eaf4", tag: "Video" },
];

export default function App() {
  const elementRef = useRef(null);
  const canvasRef = useRef(null);
  const uploadRef = useRef(null);
  const [dark, setDark] = useState(true);
  const [activeTab, setActiveTab] = useState("templates");
  const [selectedName, setSelectedName] = useState("Your design");
  const [zoom, setZoom] = useState(60);
  const [layers, setLayers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [canvasSize, setCanvasSize] = useState({ w: 1080, h: 1080 });
  const [showExport, setShowExport] = useState(false);

  const refreshLayers = (canvas = canvasRef.current) => {
    if (!canvas) return;
    const objects = canvas.getObjects();
    setLayers(objects.map((obj, i) => ({
      id: obj.id || String(i),
      name: obj.label || obj.type || "Element",
      object: obj,
    })).reverse());
    setSelected(canvas.getActiveObject() || null);
  };

  useEffect(() => {
    const canvas = new Canvas(elementRef.current, {
      width: 1080,
      height: 1080,
      backgroundColor: "#ffffff",
      preserveObjectStacking: true,
      selection: true,
    });
    canvasRef.current = canvas;
    const title = new Textbox("Your next great design\nstarts here.", {
      left: 110, top: 330, width: 860, fontSize: 78, fontWeight: "bold",
      fontFamily: "Arial", fill: "#25283a", textAlign: "center",
      lineHeight: 1.12, editable: true,
    });
    title.label = "Headline";
    canvas.add(title);
    canvas.setActiveObject(title);
    canvas.on("selection:created", () => refreshLayers(canvas));
    canvas.on("selection:updated", () => refreshLayers(canvas));
    canvas.on("selection:cleared", () => { setSelected(null); });
    canvas.on("object:added", () => refreshLayers(canvas));
    canvas.on("object:removed", () => refreshLayers(canvas));
    canvas.on("object:modified", () => refreshLayers(canvas));
    canvas.requestRenderAll();
    refreshLayers(canvas);
    return () => { canvas.dispose(); canvasRef.current = null; };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const maxW = Math.min(window.innerWidth - 340, 760);
    const scale = Math.max(0.18, Math.min(0.85, maxW / canvasSize.w));
    setZoom(Math.round(scale * 100));
    canvas.setDimensions({ width: canvasSize.w, height: canvasSize.h });
    canvas.requestRenderAll();
  }, [canvasSize]);

  const addObject = (obj, label) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    obj.label = label;
    canvas.add(obj);
    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    refreshLayers(canvas);
  };

  const addText = () => addObject(new Textbox("Add your text", {
    left: 180, top: 180, width: 520, fontSize: 58, fontFamily: "Arial",
    fill: "#202334", fontWeight: "bold", editable: true,
  }), "Text");

  const addShape = (type) => {
    const common = { left: 360, top: 360, fill: "#8b7cf6", stroke: "#ffffff", strokeWidth: 0, cornerColor: "#ffffff" };
    if (type === "square") addObject(new Rect({ ...common, width: 300, height: 220, rx: 22, ry: 22 }), "Rounded rectangle");
    if (type === "circle") addObject(new Circle({ ...common, radius: 125 }), "Circle");
    if (type === "triangle") addObject(new Triangle({ ...common, width: 260, height: 230 }), "Triangle");
  };

  const addImage = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const img = await FabricImage.fromURL(reader.result);
      img.scaleToWidth(Math.min(520, canvasSize.w * 0.55));
      img.set({ left: 180, top: 180 });
      addObject(img, file.name || "Image");
    };
    reader.readAsDataURL(file);
  };

  const deleteSelected = () => {
    const canvas = canvasRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    canvas.remove(obj);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    refreshLayers(canvas);
  };

  const duplicateSelected = () => {
    const canvas = canvasRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    obj.clone().then((copy) => {
      copy.set({ left: (obj.left || 0) + 28, top: (obj.top || 0) + 28 });
      copy.label = (obj.label || "Element") + " copy";
      canvas.add(copy);
      canvas.setActiveObject(copy);
      canvas.requestRenderAll();
      refreshLayers(canvas);
    });
  };

  const exportDesign = (format) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    const data = canvas.toDataURL({ format, multiplier: 1, quality: 0.95 });
    const link = document.createElement("a");
    link.href = data;
    link.download = (selectedName.trim() || "design").replace(/\s+/g, "-") + "." + format;
    link.click();
    setShowExport(false);
  };

  const changeBackground = (color) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.backgroundColor = color;
    canvas.requestRenderAll();
  };

  const selectLayer = (obj) => {
    const canvas = canvasRef.current;
    canvas?.setActiveObject(obj);
    canvas?.requestRenderAll();
    refreshLayers(canvas);
  };

  const tabs = [
    { id: "templates", label: "Templates", icon: <Layers size={18} /> },
    { id: "elements", label: "Elements", icon: <Square size={18} /> },
    { id: "text", label: "Text", icon: <Type size={18} /> },
    { id: "uploads", label: "Uploads", icon: <ImagePlus size={18} /> },
    { id: "background", label: "Background", icon: <Sparkles size={18} /> },
  ];

  return (
    <div className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><span /></div>
          <span>design<span className="brand-accent">studio</span></span>
        </div>
        <div className="top-divider" />
        <input className="design-name" value={selectedName} onChange={(e) => setSelectedName(e.target.value)} aria-label="Design name" />
        <div className="saved-indicator"><span /> All changes saved</div>
        <div className="top-actions">
          <button className="icon-btn" title="Undo (coming soon)" aria-label="Undo"><Undo2 size={18} /></button>
          <button className="icon-btn" title="Redo (coming soon)" aria-label="Redo"><Redo2 size={18} /></button>
          <button className="theme-btn" onClick={() => setDark(!dark)} title="Toggle theme">{dark ? <Sun size={17} /> : <Moon size={17} />}<span>{dark ? "Light" : "Dark"}</span></button>
          <button className="export-btn" onClick={() => setShowExport(!showExport)}><Download size={17} /> Export <ChevronDown size={15} /></button>
          {showExport && <div className="export-menu">
            <button onClick={() => exportDesign("png")}>Download PNG</button>
            <button onClick={() => exportDesign("jpeg")}>Download JPG</button>
          </div>}
        </div>
      </header>

      <div className="workspace">
        <aside className="tool-rail">
          {tabs.map((tab) => <button key={tab.id} className={activeTab === tab.id ? "rail-item active" : "rail-item"} onClick={() => setActiveTab(tab.id)}>
            {tab.icon}<span>{tab.label}</span>
          </button>)}
          <div className="rail-bottom"><button className="rail-item"><Settings2 size={18} /><span>Settings</span></button></div>
        </aside>

        <aside className="side-panel">
          <div className="panel-heading">
            <div><h2>{tabs.find(t => t.id === activeTab)?.label}</h2><p>Make it yours</p></div>
            <button className="subtle-icon"><PanelLeftClose size={17} /></button>
          </div>
          {activeTab === "templates" && <div className="panel-content">
            <div className="search-box"><Search size={16} /><input placeholder="Search templates" /></div>
            <div className="panel-section-title">Start with a format</div>
            <div className="template-grid">{starterTemplates.map((t) => <button className="template-card" key={t.name} onClick={() => { setCanvasSize({ w: t.w, h: t.h }); changeBackground(t.color); }}>
              <div className="template-preview" style={{ background: t.color, aspectRatio: t.w + "/" + t.h }}><span>{t.name.split(" ")[0]}</span></div>
              <strong>{t.name}</strong><small>{t.size}</small>
            </button>)}</div>
            <div className="panel-note"><Sparkles size={16} /><span>More templates and AI-powered design tools are on the roadmap.</span></div>
          </div>}
          {activeTab === "elements" && <div className="panel-content">
            <div className="panel-section-title">Basic shapes</div>
            <div className="shape-grid">
              <button onClick={() => addShape("square")}><Square size={30} /><span>Rectangle</span></button>
              <button onClick={() => addShape("circle")}><CircleIcon size={30} /><span>Circle</span></button>
              <button onClick={() => addShape("triangle")}><TriangleIcon size={30} /><span>Triangle</span></button>
            </div>
            <div className="panel-section-title">Quick actions</div>
            <button className="wide-action" onClick={addText}><Type size={17} /> Add text</button>
            <button className="wide-action" onClick={() => uploadRef.current?.click()}><Upload size={17} /> Upload image</button>
          </div>}
          {activeTab === "text" && <div className="panel-content">
            <button className="text-preset title-preset" onClick={addText}>Add a heading</button>
            <button className="text-preset subtitle-preset" onClick={addText}>Add a subheading</button>
            <button className="text-preset body-preset" onClick={addText}>Add body text</button>
            <p className="helper-copy">Double-click text on the canvas to edit it. Select text to move, resize or rotate.</p>
          </div>}
          {activeTab === "uploads" && <div className="panel-content">
            <button className="upload-drop" onClick={() => uploadRef.current?.click()}><Upload size={25} /><strong>Upload files</strong><span>PNG, JPG, WEBP supported</span></button>
            <input ref={uploadRef} type="file" accept="image/*" hidden onChange={(e) => addImage(e.target.files?.[0])} />
            <p className="helper-copy">Your images are added directly to the current design. Files are not uploaded to a server.</p>
          </div>}
          {activeTab === "background" && <div className="panel-content">
            <div className="panel-section-title">Solid colors</div>
            <div className="color-grid">{["#ffffff", "#f5e7d8", "#f5dce4", "#e4eafa", "#dcefe8", "#f5edc9", "#202334", "#111827", "#8b7cf6", "#ef8c68", "#5e9b83", "#d5d5d5"].map(c => <button key={c} style={{ background: c }} title={c} onClick={() => changeBackground(c)} />)}</div>
            <label className="color-picker-label">Custom color <input type="color" onChange={(e) => changeBackground(e.target.value)} /></label>
          </div>}
        </aside>

        <main className="editor-area">
          <div className="editor-toolbar">
            <div className="selection-tools"><MousePointer2 size={16} /><span>Select an element to edit</span></div>
            <div className="object-actions">
              <button onClick={duplicateSelected} disabled={!selected} title="Duplicate"><Copy size={16} /></button>
              <button onClick={deleteSelected} disabled={!selected} title="Delete"><Trash2 size={16} /></button>
            </div>
          </div>
          <div className="canvas-stage">
            <div className="canvas-wrap" style={{ width: canvasSize.w * zoom / 100, height: canvasSize.h * zoom / 100 }}>
              <canvas ref={elementRef} />
            </div>
          </div>
          <footer className="editor-footer">
            <div className="canvas-dimensions">{canvasSize.w} × {canvasSize.h} px</div>
            <div className="zoom-control"><button onClick={() => setZoom(Math.max(20, zoom - 5))}><Minus size={15} /></button><span>{zoom}%</span><button onClick={() => setZoom(Math.min(100, zoom + 5))}><Plus size={15} /></button></div>
          </footer>
        </main>

        <aside className="properties-panel">
          <div className="properties-heading"><h3>Layers</h3><span>{layers.length} items</span></div>
          <div className="layer-list">{layers.map((layer, index) => <button key={layer.id + index} className={selected === layer.object ? "layer-row selected" : "layer-row"} onClick={() => selectLayer(layer.object)}>
            <span className="layer-thumb">{layer.object.type === "textbox" ? <Type size={15} /> : layer.object.type === "image" ? <ImagePlus size={15} /> : <Square size={15} />}</span>
            <span className="layer-name">{layer.name}</span>
          </button>)}</div>
          <div className="properties-bottom">
            <div className="panel-section-title">Quick tip</div>
            <p>Click any object on the canvas to select it. Drag to move, use corner handles to resize, and the top toolbar to duplicate or delete.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
