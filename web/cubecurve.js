// Loads the Blood module (cubecurve.wasm) and calls it.
//
// The module does all the work: it reads a data file, does the statistics and
// writes each part of the page as text. This file only moves bytes in and out
// of the module's memory.

export const PARTS = { summary: 0, spread: 1, rank: 2, table: 3 };

export class Charts {
  #e;
  #data = { at: 0, size: 0 };
  #out = { at: 0, size: 0 };
  #decoder = new TextDecoder();

  /** @param {BufferSource | Response | Promise<Response>} source the wasm file */
  static async load(source) {
    const streamed = source instanceof Promise || (typeof Response !== "undefined" && source instanceof Response);
    const { instance } = streamed
      ? await WebAssembly.instantiateStreaming(source, {})
      : await WebAssembly.instantiate(source, {});
    const charts = new Charts();
    charts.#e = instance.exports;
    if (charts.#e.__wasm_call_ctors) charts.#e.__wasm_call_ctors();
    return charts;
  }

  #alloc(slot, size) {
    if (slot.at) this.#e.blood_free(slot.at, slot.size);
    slot.at = this.#e.blood_alloc(size, 16) >>> 0;
    slot.size = slot.at ? size : 0;
    if (!slot.at) throw new Error("cubecurve: out of memory");
  }

  /** Give the module the bytes of one data file (web/data/*.json). */
  setData(bytes) {
    this.#alloc(this.#data, bytes.byteLength);
    new Uint8Array(this.#e.memory.buffer, this.#data.at, bytes.byteLength).set(bytes);
  }

  /**
   * One part of the page as text, for the reader's choices.
   * @param {{measure: number, group: number, tiers: number, adjusted: boolean, width: number}} options
   * @param {number} part one of PARTS
   */
  render(options, part) {
    if (!this.#data.at) throw new Error("cubecurve: no data loaded");
    if (!this.#out.at) this.#alloc(this.#out, 1 << 18);
    for (;;) {
      const length = this.#e.cc_render(
        this.#data.at, this.#data.size,
        options.measure, options.group, options.tiers, options.adjusted ? 1 : 0, Math.round(options.width),
        part, this.#out.at, this.#out.size,
      ) >>> 0;
      if (length === 0) throw new Error("cubecurve: the data file is not a card snapshot");
      if (length <= this.#out.size) {
        // Read through a fresh view: the module's memory may have grown.
        return this.#decoder.decode(new Uint8Array(this.#e.memory.buffer, this.#out.at, length));
      }
      this.#alloc(this.#out, length + (length >> 2));
    }
  }
}
