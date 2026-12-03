import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, Rect, Circle, Triangle, Textbox, FabricImage } from "fabric";
import {
  Sun, Moon, MousePointer2, Type, Square, Circle as CircleIcon, Triangle as TriangleIcon,
  ImagePlus, Download, Trash2, Copy, Layers, ChevronDown, Plus, Minus, Upload,
  Undo2, Redo2, AlignCenter, Sparkles, Search, PanelLeftClose, Settings2, Wand2,
  Eraser, Bold, Italic, AlignLeft, AlignRight, RotateCcw, SlidersHorizontal, X,
  Image as ImageIcon, MoveUp, MoveDown, Check, LoaderCircle
} from "lucide-react";

const starterTemplates = [
  { name: "Instagram Post", size: "1080 × 1080", w: 1080, h: 1080, color: "#f5e7d8", tag: "Social" },
  { name: "Etsy Listing", size: "2000 × 2000", w: 2000, h: 2000, color: "#f0e8dc", tag: "E-commerce" },
  { name: "Pinterest Pin", size: "1000 × 1500", w: 1000, h: 1500, color: "#f5e2e5", tag: "Social" },
  { name: "YouTube Thumbnail", size: "1280 × 720", w: 1280, h: 720, color: "#e3eaf4", tag: "Video" },
  { name: "Facebook Cover", size: "1640 × 924", w: 1640, h: 924, color: "#e7e9f8", tag: "Social" },
  { name: "Presentation", size: "1920 × 1080", w: 1920, h: 1080, color: "#e9eee9", tag: "Business" },
];

const fonts = ["Arial", "Georgia", "Impact", "Verdana", "Trebuchet MS", "Times New Roman", "Courier New"];

export default function App() {
  const elementRef = useRef(null);
  const canvasRef = useRef(null);
  const uploadRef = useRef(null);
  const previewRef = useRef(null);
  const maskRef = useRef(null);
  const inpaintImageRef = useRef(null);
  const drawingRef = useRef(false);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);
  const historyTimerRef = useRef(null);
  const [dark, setDark] = useState(true);
  const [activeTab, setActiveTab] = useState("templates");
  const [selectedName, setSelectedName] = useState("Untitled design");
  const [zoom, setZoom] = useState(60);
  const [layers, setLayers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [canvasSize, setCanvasSize] = useState({ w: 1080, h: 1080 });
  const [showExport, setShowExport] = useState(false);
  const [showRemover, setShowRemover] = useState(false);
  const [brushSize, setBrushSize] = useState(28);
  const [removing, setRemoving] = useState(false);
  const [removerError, setRemoverError] = useState("");
  const [removerReady, setRemoverReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [fontSize, setFontSize] = useState(48);
  const [fontFamily, setFontFamily] = useState("Arial");
  const [textColor, setTextColor] = useState("#202334");
  const [opacity, setOpacity] = useState(100);

  const toast = (message) => { setNotice(message); window.clearTimeout(toast.timer); toast.timer = window.setTimeout(() => setNotice(""), 2800); };

  const saveHistory = useCallback((canvas = canvasRef.current) => {
    if (!canvas) return;
    window.clearTimeout(historyTimerRef.current);
    historyTimerRef.current = window.setTimeout(() => {
      const snapshot = JSON.stringify(canvas.toJSON(["label"]));
      const history = historyRef.current.slice(0, historyIndexRef.current + 1);
      if (history[history.length - 1] !== snapshot) {
        history.push(snapshot);
        if (history.length > 40) history.shift();
        historyRef.current = history;
        historyIndexRef.current = history.length - 1;
      }
    }, 180);
  }, []);

  const refreshLayers = useCallback((canvas = canvasRef.current) => {
    if (!canvas) return;
    const objects = canvas.getObjects();
    setLayers(objects.map((obj, i) => ({
      id: obj.id || String(i),
      name: obj.label || (obj.type === "textbox" ? "Text" : obj.type === "image" ? "Image" : obj.type || "Element"),
      object: obj,
    })).reverse());
    setSelected(canvas.getActiveObject() || null);
  }, []);

  useEffect(() => {
    const canvas = new Canvas(elementRef.current, {
      width: 1080, height: 1080, backgroundColor: "#ffffff",
      preserveObjectStacking: true, selection: true, stopContextMenu: true,
    });
    canvasRef.current = canvas;
    const title = new Textbox("Your next great design\nstarts here.", {
      left: 110, top: 330, width: 860, fontSize: 78, fontWeight: "bold",
      fontFamily: "Arial", fill: "#25283a", textAlign: "center", lineHeight: 1.12,
      editable: true, splitByGrapheme: true,
    });
    title.label = "Headline";
    canvas.add(title);
    canvas.setActiveObject(title);
    const refresh = () => { refreshLayers(canvas); saveHistory(canvas); };
    canvas.on("selection:created", () => refreshLayers(canvas));
    canvas.on("selection:updated", () => refreshLayers(canvas));
    canvas.on("selection:cleared", () => setSelected(null));
    canvas.on("object:added", refresh);
    canvas.on("object:removed", refresh);
    canvas.on("object:modified", refresh);
    canvas.on("text:changed", refresh);
    canvas.requestRenderAll();
    refreshLayers(canvas);
    historyRef.current = [JSON.stringify(canvas.toJSON(["label"]))];
    historyIndexRef.current = 0;
    return () => { window.clearTimeout(historyTimerRef.current); canvas.dispose(); canvasRef.current = null; };
  }, [refreshLayers, saveHistory]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const maxW = Math.max(260, Math.min(window.innerWidth - 370, 780));
    const scale = Math.max(0.18, Math.min(0.85, maxW / canvasSize.w));
    setZoom(Math.round(scale * 100));
    canvas.setDimensions({ width: canvasSize.w, height: canvasSize.h });
    canvas.requestRenderAll();
  }, [canvasSize]);

  useEffect(() => {
    if (!selected) return;
    if (selected.type === "textbox" || selected.type === "i-text" || selected.type === "text") {
      setFontSize(Math.round(selected.fontSize || 48));
      setFontFamily(selected.fontFamily || "Arial");
      setTextColor(selected.fill || "#202334");
    }
    setOpacity(Math.round((selected.opacity ?? 1) * 100));
  }, [selected]);

  const addObject = (obj, label) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    obj.label = label;
    canvas.add(obj);
    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    refreshLayers(canvas);
    saveHistory(canvas);
  };

  const addText = (preset = "body") => {
    const configs = {
      heading: { text: "Add a heading", size: 68, weight: "bold" },
      subheading: { text: "Add a subheading", size: 42, weight: "bold" },
      body: { text: "Add your text", size: 30, weight: "normal" },
    };
    const c = configs[preset];
    addObject(new Textbox(c.text, {
      left: 180, top: 180, width: 650, fontSize: c.size, fontFamily: "Arial",
      fill: "#202334", fontWeight: c.weight, editable: true, splitByGrapheme: true,
    }), preset === "heading" ? "Heading" : preset === "subheading" ? "Subheading" : "Text");
  };

  const addShape = (type) => {
    const common = { left: 360, top: 360, fill: "#8b7cf6", stroke: "#ffffff", strokeWidth: 0 };
    if (type === "square") addObject(new Rect({ ...common, width: 300, height: 220, rx: 22, ry: 22 }), "Rounded rectangle");
    if (type === "circle") addObject(new Circle({ ...common, radius: 125 }), "Circle");
    if (type === "triangle") addObject(new Triangle({ ...common, width: 260, height: 230 }), "Triangle");
  };

  const addImage = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const img = await FabricImage.fromURL(reader.result);
        img.scaleToWidth(Math.min(650, canvasSize.w * 0.62));
        img.set({ left: 180, top: 180 });
        addObject(img, file.name || "Image");
      } catch { toast("Image load nahi ho saki. Doosri image try karein."); }
    };
    reader.readAsDataURL(file);
    if (uploadRef.current) uploadRef.current.value = "";
  };

  const deleteSelected = () => {
    const canvas = canvasRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    if (obj.type === "activeSelection") obj.forEachObject((item) => canvas.remove(item));
    else canvas.remove(obj);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    refreshLayers(canvas);
    saveHistory(canvas);
  };

  const duplicateSelected = async () => {
    const canvas = canvasRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    const copy = await obj.clone();
    copy.set({ left: (obj.left || 0) + 28, top: (obj.top || 0) + 28 });
    copy.label = (obj.label || "Element") + " copy";
    canvas.add(copy);
    canvas.setActiveObject(copy);
    canvas.requestRenderAll();
    refreshLayers(canvas);
    saveHistory(canvas);
  };

  const restoreHistory = async (index) => {
    const canvas = canvasRef.current;
    if (!canvas || index < 0 || index >= historyRef.current.length) return;
    historyIndexRef.current = index;
    await canvas.loadFromJSON(JSON.parse(historyRef.current[index]));
    canvas.requestRenderAll();
    refreshLayers(canvas);
  };
  const undo = () => restoreHistory(historyIndexRef.current - 1);
  const redo = () => restoreHistory(historyIndexRef.current + 1);

  const exportDesign = (format) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    const data = canvas.toDataURL({ format: format === "jpg" ? "jpeg" : format, multiplier: 1, quality: 0.96 });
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
    saveHistory(canvas);
  };

  const selectLayer = (obj) => {
    const canvas = canvasRef.current;
    canvas?.setActiveObject(obj);
    canvas?.requestRenderAll();
    refreshLayers(canvas);
  };

  const updateSelected = (props) => {
    if (!selected) return;
    selected.set(props);
    canvasRef.current?.requestRenderAll();
    refreshLayers();
    saveHistory();
  };

  const loadOpenCV = () => new Promise((resolve, reject) => {
    if (window.cv && window.cv.Mat) return resolve(window.cv);
    if (window.__opencvLoading) {
      const start = Date.now();
      const check = () => {
        if (window.cv && window.cv.Mat) resolve(window.cv);
        else if (Date.now() - start > 25000) reject(new Error("OpenCV load timeout"));
        else window.setTimeout(check, 250);
      };
      check(); return;
    }
    window.__opencvLoading = true;
    const script = document.createElement("script");
    script.src = "https://docs.opencv.org/4.x/opencv.js";
    script.async = true;
    script.onload = () => {
      const start = Date.now();
      const check = () => {
        if (window.cv && window.cv.Mat) resolve(window.cv);
        else if (Date.now() - start > 30000) reject(new Error("OpenCV load timeout"));
        else window.setTimeout(check, 250);
      };
      check();
    };
    script.onerror = () => reject(new Error("OpenCV download failed"));
    document.head.appendChild(script);
  });

  const openRemover = async () => {
    if (!selected || selected.type !== "image") {
      toast("Pehle canvas par image select karein.");
      return;
    }
    const imageEl = selected.getElement();
    if (!imageEl) return;
    inpaintImageRef.current = { object: selected, element: imageEl };
    setRemoverError("");
    setShowRemover(true);
    setRemoverReady(false);
    try {
      await loadOpenCV();
      setRemoverReady(true);
    } catch {
      setRemoverError("AI inpainting engine load nahi hua. Internet connection check karke dobara try karein.");
    }
  };

  useEffect(() => {
    if (!showRemover || !inpaintImageRef.current) return;
    const image = inpaintImageRef.current.element;
    const preview = previewRef.current;
    const mask = maskRef.current;
    if (!preview || !mask || !image) return;
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    preview.width = mask.width = w;
    preview.height = mask.height = h;
    const pctx = preview.getContext("2d");
    pctx.clearRect(0, 0, w, h);
    pctx.drawImage(image, 0, 0, w, h);
    const mctx = mask.getContext("2d");
    mctx.fillStyle = "#000";
    mctx.fillRect(0, 0, w, h);
  }, [showRemover]);

  const brushPoint = (event) => {
    const canvas = maskRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
  };
  const startBrush = (event) => {
    if (!removerReady) return;
    drawingRef.current = true;
    maskRef.current?.setPointerCapture?.(event.pointerId);
    const p = brushPoint(event);
    if (!p) return;
    const ctx = maskRef.current.getContext("2d");
    const scale = maskRef.current.width / maskRef.current.getBoundingClientRect().width;
    ctx.beginPath(); ctx.arc(p.x, p.y, brushSize * scale / 2, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  };
  const moveBrush = (event) => {
    if (!drawingRef.current || !maskRef.current) return;
    const p = brushPoint(event);
    const ctx = maskRef.current.getContext("2d");
    const scale = maskRef.current.width / maskRef.current.getBoundingClientRect().width;
    ctx.lineTo(p.x, p.y); ctx.strokeStyle = "#fff"; ctx.lineWidth = brushSize * scale;
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  };
  const endBrush = () => { drawingRef.current = false; maskRef.current?.getContext("2d")?.beginPath(); };
  const clearMask = () => {
    const c = maskRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, c.width, c.height);
  };

  const applyTextRemoval = async () => {
    if (!removerReady || !maskRef.current || !previewRef.current) return;
    setRemoving(true);
    setRemoverError("");
    try {
      const cv = window.cv;
      const source = cv.imread(previewRef.current);
      const mask = cv.imread(maskRef.current);
      const output = new cv.Mat();
      cv.cvtColor(mask, mask, cv.COLOR_RGBA2GRAY);
      cv.threshold(mask, mask, 10, 255, cv.THRESH_BINARY);
      cv.inpaint(source, mask, output, 4, cv.INPAINT_TELEA);
      const resultCanvas = document.createElement("canvas");
      cv.imshow(resultCanvas, output);
      const resultUrl = resultCanvas.toDataURL("image/png");
      const replacement = await FabricImage.fromURL(resultUrl);
      const old = inpaintImageRef.current.object;
      replacement.set({
        left: old.left, top: old.top, scaleX: old.scaleX, scaleY: old.scaleY,
        angle: old.angle, flipX: old.flipX, flipY: old.flipY, opacity: old.opacity,
        originX: old.originX, originY: old.originY,
      });
      replacement.label = old.label || "Image";
      const canvas = canvasRef.current;
      canvas.remove(old);
      canvas.add(replacement);
      canvas.setActiveObject(replacement);
      canvas.requestRenderAll();
      refreshLayers(canvas);
      saveHistory(canvas);
      source.delete(); mask.delete(); output.delete();
      setShowRemover(false);
      toast("Marked area remove ho gaya. Zaroorat par Undo use karein.");
    } catch (error) {
      setRemoverError("Removal complete nahi hui. Chhota brush area select karke dobara try karein.");
    } finally { setRemoving(false); }
  };

  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      const typing = tag === "input" || tag === "textarea" || event.target?.isContentEditable;
      if (!typing && (event.key === "Delete" || event.key === "Backspace")) {
        event.preventDefault(); deleteSelected();
      }
      if (!typing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault(); event.shiftKey ? redo() : undo();
      }
      if (!typing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault(); redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const tabs = [
    { id: "templates", label: "Templates", icon: <Layers size={18} /> },
    { id: "elements", label: "Elements", icon: <Square size={18} /> },
    { id: "text", label: "Text", icon: <Type size={18} /> },
    { id: "uploads", label: "Uploads", icon: <ImagePlus size={18} /> },
    { id: "background", label: "Background", icon: <Sparkles size={18} /> },
    { id: "ai", label: "AI Tools", icon: <Wand2 size={18} /> },
  ];

  return (
    <div className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><span /></div><span>mini<span className="brand-accent">canva</span> ai</span></div>
        <div className="top-divider" />
        <input className="design-name" value={selectedName} onChange={(e) => setSelectedName(e.target.value)} aria-label="Design name" />
        <div className="saved-indicator"><span /> Auto history on</div>
        <div className="top-actions">
          <button className="icon-btn" onClick={undo} title="Undo (Ctrl+Z)" disabled={historyIndexRef.current <= 0}><Undo2 size={18} /></button>
          <button className="icon-btn" onClick={redo} title="Redo (Ctrl+Y)" disabled={historyIndexRef.current >= historyRef.current.length - 1}><Redo2 size={18} /></button>
          <button className="theme-btn" onClick={() => setDark(!dark)} title="Toggle theme">{dark ? <Sun size={17} /> : <Moon size={17} />}<span>{dark ? "Light" : "Dark"}</span></button>
          <button className="export-btn" onClick={() => setShowExport(!showExport)}><Download size={17} /> Export <ChevronDown size={15} /></button>
          {showExport && <div className="export-menu">
            <button onClick={() => exportDesign("png")}>Download PNG</button>
            <button onClick={() => exportDesign("jpg")}>Download JPG</button>
          </div>}
        </div>
      </header>

      <div className="workspace">
        <aside className="tool-rail">
          {tabs.map((tab) => <button key={tab.id} className={activeTab === tab.id ? "rail-item active" : "rail-item"} onClick={() => setActiveTab(tab.id)}>{tab.icon}<span>{tab.label}</span></button>)}
          <div className="rail-bottom"><button className="rail-item"><Settings2 size={18} /><span>Settings</span></button></div>
        </aside>

        <aside className="side-panel">
          <div className="panel-heading"><div><h2>{tabs.find(t => t.id === activeTab)?.label}</h2><p>Design something great</p></div><button className="subtle-icon"><PanelLeftClose size={17} /></button></div>
          {activeTab === "templates" && <div className="panel-content">
            <div className="search-box"><Search size={16} /><input placeholder="Search templates" /></div>
            <div className="panel-section-title">Start with a format</div>
            <div className="template-grid">{starterTemplates.map((t) => <button className="template-card" key={t.name} onClick={() => { setCanvasSize({ w: t.w, h: t.h }); changeBackground(t.color); }}>
              <div className="template-preview" style={{ background: t.color, aspectRatio: t.w + "/" + t.h }}><span>{t.name.split(" ")[0]}</span></div><strong>{t.name}</strong><small>{t.size}</small>
            </button>)}</div>
            <div className="panel-note"><Sparkles size={16} /><span>Choose a canvas size, then build with editable elements.</span></div>
          </div>}
          {activeTab === "elements" && <div className="panel-content">
            <div className="panel-section-title">Basic shapes</div>
            <div className="shape-grid">
              <button onClick={() => addShape("square")}><Square size={30} /><span>Rectangle</span></button>
              <button onClick={() => addShape("circle")}><CircleIcon size={30} /><span>Circle</span></button>
              <button onClick={() => addShape("triangle")}><TriangleIcon size={30} /><span>Triangle</span></button>
            </div>
            <div className="panel-section-title">Quick actions</div>
            <button className="wide-action" onClick={() => addText("heading")}><Type size={17} /> Add heading</button>
            <button className="wide-action" onClick={() => uploadRef.current?.click()}><Upload size={17} /> Upload image</button>
          </div>}
          {activeTab === "text" && <div className="panel-content">
            <button className="text-preset title-preset" onClick={() => addText("heading")}>Add a heading</button>
            <button className="text-preset subtitle-preset" onClick={() => addText("subheading")}>Add a subheading</button>
            <button className="text-preset body-preset" onClick={() => addText("body")}>Add body text</button>
            <p className="helper-copy">Canvas par text ko double-click karke edit karein. Select karke right panel se font aur color change karein.</p>
          </div>}
          {activeTab === "uploads" && <div className="panel-content">
            <button className="upload-drop" onClick={() => uploadRef.current?.click()}><Upload size={25} /><strong>Upload files</strong><span>PNG, JPG, WEBP supported</span></button>
            <input ref={uploadRef} type="file" accept="image/*" hidden onChange={(e) => addImage(e.target.files?.[0])} />
            <p className="helper-copy">Images aapke browser mein process hoti hain; server par upload nahi hotin.</p>
          </div>}
          {activeTab === "background" && <div className="panel-content">
            <div className="panel-section-title">Solid colors</div>
            <div className="color-grid">{["#ffffff", "#f5e7d8", "#f5dce4", "#e4eafa", "#dcefe8", "#f5edc9", "#202334", "#111827", "#8b7cf6", "#ef8c68", "#5e9b83", "#d5d5d5"].map(c => <button key={c} style={{ background: c }} title={c} onClick={() => changeBackground(c)} />)}</div>
            <label className="color-picker-label">Custom color <input type="color" onChange={(e) => changeBackground(e.target.value)} /></label>
          </div>}
          {activeTab === "ai" && <div className="panel-content">
            <div className="ai-feature"><div className="ai-feature-icon"><Eraser size={20} /></div><div><strong>Image Text / Object Remover</strong><p>Brush over unwanted writing or small objects and remove them.</p></div></div>
            <button className="wide-action primary-action" onClick={openRemover}><Wand2 size={17} /> Open Text Remover</button>
            <p className="helper-copy">Pehle canvas par image select karein. This tool uses OpenCV inpainting in your browser. Results depend on the surrounding image.</p>
            <div className="ai-feature"><div className="ai-feature-icon"><ImageIcon size={20} /></div><div><strong>Background Remover</strong><p>Coming next: AI background cutout.</p></div></div>
            <div className="ai-feature"><div className="ai-feature-icon"><Sparkles size={20} /></div><div><strong>AI Image Generator</strong><p>Coming next: prompt-based image creation.</p></div></div>
          </div>}
        </aside>

        <main className="editor-area">
          <div className="editor-toolbar">
            <div className="selection-tools"><MousePointer2 size={16} /><span>{selected ? (selected.label || selected.type || "Selected element") : "Select an element to edit"}</span></div>
            <div className="object-actions">
              <button onClick={duplicateSelected} disabled={!selected} title="Duplicate"><Copy size={16} /></button>
              <button onClick={openRemover} disabled={!selected || selected.type !== "image"} title="Remove text from image"><Eraser size={16} /></button>
              <button onClick={deleteSelected} disabled={!selected} title="Delete selected (Del)"><Trash2 size={16} /></button>
            </div>
          </div>
          <div className="canvas-stage">
            <div className="canvas-wrap" style={{ width: canvasSize.w * zoom / 100, height: canvasSize.h * zoom / 100 }}><canvas ref={elementRef} /></div>
          </div>
          <footer className="editor-footer"><div className="canvas-dimensions">{canvasSize.w} × {canvasSize.h} px</div><div className="zoom-control"><button onClick={() => setZoom(Math.max(20, zoom - 5))}><Minus size={15} /></button><span>{zoom}%</span><button onClick={() => setZoom(Math.min(100, zoom + 5))}><Plus size={15} /></button></div></footer>
        </main>

        <aside className="properties-panel">
          <div className="properties-heading"><h3>{selected ? "Edit element" : "Layers"}</h3><span>{layers.length} items</span></div>
          {selected && <div className="properties-controls">
            {(selected.type === "textbox" || selected.type === "i-text" || selected.type === "text") && <>
              <label>Font family<select value={fontFamily} onChange={(e) => { setFontFamily(e.target.value); updateSelected({ fontFamily: e.target.value }); }}>{fonts.map(f => <option key={f}>{f}</option>)}</select></label>
              <label>Font size<div className="inline-control"><input type="number" min="8" max="240" value={fontSize} onChange={(e) => { const n = Number(e.target.value); setFontSize(n); updateSelected({ fontSize: n }); }} /></div></label>
              <label>Text color<input type="color" value={typeof textColor === "string" && textColor.startsWith("#") ? textColor : "#202334"} onChange={(e) => { setTextColor(e.target.value); updateSelected({ fill: e.target.value }); }} /></label>
              <div className="format-buttons">
                <button onClick={() => updateSelected({ fontWeight: selected.fontWeight === "bold" ? "normal" : "bold" })} title="Bold"><Bold size={16} /></button>
                <button onClick={() => updateSelected({ fontStyle: selected.fontStyle === "italic" ? "normal" : "italic" })} title="Italic"><Italic size={16} /></button>
                <button onClick={() => updateSelected({ textAlign: "left" })} title="Align left"><AlignLeft size={16} /></button>
                <button onClick={() => updateSelected({ textAlign: "center" })} title="Align center"><AlignCenter size={16} /></button>
                <button onClick={() => updateSelected({ textAlign: "right" })} title="Align right"><AlignRight size={16} /></button>
              </div>
            </>}
            <label>Opacity <span>{opacity}%</span><input type="range" min="5" max="100" value={opacity} onChange={(e) => { setOpacity(Number(e.target.value)); updateSelected({ opacity: Number(e.target.value) / 100 }); }} /></label>
            <div className="property-action-row"><button onClick={duplicateSelected}><Copy size={14} /> Duplicate</button><button onClick={deleteSelected}><Trash2 size={14} /> Delete</button></div>
          </div>}
          <div className="properties-heading layers-subheading"><h3>Layers</h3><span>{layers.length}</span></div>
          <div className="layer-list">{layers.map((layer, index) => <button key={layer.id + index} className={selected === layer.object ? "layer-row selected" : "layer-row"} onClick={() => selectLayer(layer.object)}>
            <span className="layer-thumb">{layer.object.type === "textbox" ? <Type size={15} /> : layer.object.type === "image" ? <ImagePlus size={15} /> : <Square size={15} />}</span><span className="layer-name">{layer.name}</span>
          </button>)}</div>
          <div className="properties-bottom"><div className="panel-section-title">Quick tip</div><p>Text ya object select karke Delete dabayein. Ctrl+Z se undo aur Ctrl+Y se redo karein.</p></div>
        </aside>
      </div>

      {showRemover && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !removing) setShowRemover(false); }}>
        <section className="remover-modal">
          <div className="modal-header"><div><div className="modal-kicker"><Sparkles size={14} /> MINI CANVA AI TOOL</div><h2>Text & Object Remover</h2><p>Unwanted area par brush karein, phir Remove dabayein.</p></div><button className="modal-close" onClick={() => setShowRemover(false)} disabled={removing}><X size={20} /></button></div>
          <div className="remover-canvas-wrap">
            <div className="remover-canvas-stack"><canvas ref={previewRef} className="remover-preview" /><canvas ref={maskRef} className="remover-mask" onPointerDown={startBrush} onPointerMove={moveBrush} onPointerUp={endBrush} onPointerCancel={endBrush} /></div>
          </div>
          <div className="remover-controls"><label><SlidersHorizontal size={16} /> Brush size <input type="range" min="8" max="90" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} /><strong>{brushSize}px</strong></label><button className="secondary-btn" onClick={clearMask}><RotateCcw size={15} /> Clear marks</button></div>
          {removerError && <div className="remover-error">{removerError}</div>}
          {!removerReady && !removerError && <div className="remover-loading"><LoaderCircle size={17} /> Loading image processing engine…</div>}
          <div className="modal-footer"><span>Brush over letters and nearby background for best results.</span><button className="remove-btn" onClick={applyTextRemoval} disabled={!removerReady || removing}>{removing ? <><LoaderCircle size={16} /> Removing…</> : <><Wand2 size={16} /> Remove marked area</>}</button></div>
        </section>
      </div>}
      {notice && <div className="toast-message"><Check size={16} /> {notice}</div>}
    </div>
  );
}
