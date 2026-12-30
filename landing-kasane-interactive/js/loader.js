/* Asset loader. A classic script, loaded before Three.js, so the downloads start as early as possible.
   It decodes every texture, waits for the display font and unpacks the 3D models, then shares them
   on window.kasaneLoading for the modules. The passage counter ("7 / 17") listens to its progress events. */
(() => {
  const textures = {
    RELIC_ATLAS: "assets/images/relic-atlas.avif",
    AYA: "assets/images/aya.avif",
    GORO: "assets/images/goro.avif",
    SHION: "assets/images/shion.avif",
    CITY: "assets/images/city.avif",
    SHRINE: "assets/images/shrine.avif",
    FOREST: "assets/images/forest.avif",
    STONE: "assets/images/stone.avif",
    GATE: "assets/images/gate.avif",
    MOSS: "assets/images/moss.avif",
    BARK: "assets/images/bark.avif",
    LEAF: "assets/images/leaf.avif",
    VELVET: "assets/images/velvet.avif",
    PETAL: "assets/images/petal.avif",
  };

  const loading = (window.kasaneLoading = {
    total: Object.keys(textures).length + 3, // the textures, plus models, font and the first 3D frame
    settled: 0,
    loaded: 0,
    failed: [],
    images: {},
    geometry: null,
  });

  const complete = (name, error) => {
    loading.settled++;
    if (error) loading.failed.push(name);
    else loading.loaded++;
    const { loaded, settled, total } = loading;
    window.dispatchEvent(
      new CustomEvent("kasane:asset-progress", {
        detail: { name, loaded, settled, total, failed: loading.failed.length },
      }),
    );
  };

  // The 3D models ship as one gzipped JSON file, unpacked in a stream by the browser itself.
  const models = Promise.all([
    import("../assets/models/geometry-codec.js"),
    fetch("assets/models/geometry.bin").then((response) => {
      if (!response.ok) throw new Error("Geometry unavailable");
      return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
    }),
  ])
    .then(([codec, data]) => {
      loading.geometry = codec.restoreGeometry(data);
      complete("MODELS");
    })
    .catch((error) => {
      console.warn("KASANE model load error", error);
      complete("MODELS", error);
    });

  const images = Object.entries(textures).map(async ([name, source]) => {
    try {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = source;
      await image.decode();
      loading.images[name] = image;
      complete(name);
    } catch (error) {
      complete(name, error);
    }
  });

  const font = document.fonts.load('800 24px "Shippori Mincho B1"', "KASANE").then(
    () => complete("FONT"),
    (error) => complete("FONT", error),
  );

  let resolveScene;
  const sceneReady = new Promise((resolve) => (resolveScene = resolve));
  let sceneDone = false;
  loading.finishScene = (error) => {
    if (sceneDone) return;
    sceneDone = true;
    complete("SCENE", error);
    resolveScene();
  };

  loading.assetsReady = Promise.all([...images, font, models]);
  loading.ready = Promise.all([loading.assetsReady, sceneReady]).then(() => ({
    loaded: loading.loaded,
    failed: [...loading.failed],
  }));
})();
