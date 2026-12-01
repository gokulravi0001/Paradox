"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/gifenc/dist/gifenc.js
var require_gifenc = __commonJS({
  "node_modules/gifenc/dist/gifenc.js"(exports2) {
    var __defProp2 = Object.defineProperty;
    var __markAsModule = (target) => __defProp2(target, "__esModule", { value: true });
    var __export2 = (target, all) => {
      for (var name in all)
        __defProp2(target, name, { get: all[name], enumerable: true });
    };
    __markAsModule(exports2);
    __export2(exports2, {
      GIFEncoder: () => GIFEncoder3,
      applyPalette: () => applyPalette3,
      default: () => src_default,
      nearestColor: () => nearestColor,
      nearestColorIndex: () => nearestColorIndex,
      nearestColorIndexWithDistance: () => nearestColorIndexWithDistance,
      prequantize: () => prequantize,
      quantize: () => quantize3,
      snapColorsToPalette: () => snapColorsToPalette
    });
    var constants_default = {
      signature: "GIF",
      version: "89a",
      trailer: 59,
      extensionIntroducer: 33,
      applicationExtensionLabel: 255,
      graphicControlExtensionLabel: 249,
      imageSeparator: 44,
      signatureSize: 3,
      versionSize: 3,
      globalColorTableFlagMask: 128,
      colorResolutionMask: 112,
      sortFlagMask: 8,
      globalColorTableSizeMask: 7,
      applicationIdentifierSize: 8,
      applicationAuthCodeSize: 3,
      disposalMethodMask: 28,
      userInputFlagMask: 2,
      transparentColorFlagMask: 1,
      localColorTableFlagMask: 128,
      interlaceFlagMask: 64,
      idSortFlagMask: 32,
      localColorTableSizeMask: 7
    };
    function createStream(initialCapacity = 256) {
      let cursor = 0;
      let contents = new Uint8Array(initialCapacity);
      return {
        get buffer() {
          return contents.buffer;
        },
        reset() {
          cursor = 0;
        },
        bytesView() {
          return contents.subarray(0, cursor);
        },
        bytes() {
          return contents.slice(0, cursor);
        },
        writeByte(byte) {
          expand(cursor + 1);
          contents[cursor] = byte;
          cursor++;
        },
        writeBytes(data, offset = 0, byteLength = data.length) {
          expand(cursor + byteLength);
          for (let i = 0; i < byteLength; i++) {
            contents[cursor++] = data[i + offset];
          }
        },
        writeBytesView(data, offset = 0, byteLength = data.byteLength) {
          expand(cursor + byteLength);
          contents.set(data.subarray(offset, offset + byteLength), cursor);
          cursor += byteLength;
        }
      };
      function expand(newCapacity) {
        var prevCapacity = contents.length;
        if (prevCapacity >= newCapacity)
          return;
        var CAPACITY_DOUBLING_MAX = 1024 * 1024;
        newCapacity = Math.max(newCapacity, prevCapacity * (prevCapacity < CAPACITY_DOUBLING_MAX ? 2 : 1.125) >>> 0);
        if (prevCapacity != 0)
          newCapacity = Math.max(newCapacity, 256);
        const oldContents = contents;
        contents = new Uint8Array(newCapacity);
        if (cursor > 0)
          contents.set(oldContents.subarray(0, cursor), 0);
      }
    }
    var BITS = 12;
    var DEFAULT_HSIZE = 5003;
    var MASKS = [
      0,
      1,
      3,
      7,
      15,
      31,
      63,
      127,
      255,
      511,
      1023,
      2047,
      4095,
      8191,
      16383,
      32767,
      65535
    ];
    function lzwEncode(width, height, pixels, colorDepth, outStream = createStream(512), accum = new Uint8Array(256), htab = new Int32Array(DEFAULT_HSIZE), codetab = new Int32Array(DEFAULT_HSIZE)) {
      const hsize = htab.length;
      const initCodeSize = Math.max(2, colorDepth);
      accum.fill(0);
      codetab.fill(0);
      htab.fill(-1);
      let cur_accum = 0;
      let cur_bits = 0;
      const init_bits = initCodeSize + 1;
      const g_init_bits = init_bits;
      let clear_flg = false;
      let n_bits = g_init_bits;
      let maxcode = (1 << n_bits) - 1;
      const ClearCode = 1 << init_bits - 1;
      const EOFCode = ClearCode + 1;
      let free_ent = ClearCode + 2;
      let a_count = 0;
      let ent = pixels[0];
      let hshift = 0;
      for (let fcode = hsize; fcode < 65536; fcode *= 2) {
        ++hshift;
      }
      hshift = 8 - hshift;
      outStream.writeByte(initCodeSize);
      output(ClearCode);
      const length = pixels.length;
      for (let idx = 1; idx < length; idx++) {
        next_block: {
          const c = pixels[idx];
          const fcode = (c << BITS) + ent;
          let i = c << hshift ^ ent;
          if (htab[i] === fcode) {
            ent = codetab[i];
            break next_block;
          }
          const disp = i === 0 ? 1 : hsize - i;
          while (htab[i] >= 0) {
            i -= disp;
            if (i < 0)
              i += hsize;
            if (htab[i] === fcode) {
              ent = codetab[i];
              break next_block;
            }
          }
          output(ent);
          ent = c;
          if (free_ent < 1 << BITS) {
            codetab[i] = free_ent++;
            htab[i] = fcode;
          } else {
            htab.fill(-1);
            free_ent = ClearCode + 2;
            clear_flg = true;
            output(ClearCode);
          }
        }
      }
      output(ent);
      output(EOFCode);
      outStream.writeByte(0);
      return outStream.bytesView();
      function output(code) {
        cur_accum &= MASKS[cur_bits];
        if (cur_bits > 0)
          cur_accum |= code << cur_bits;
        else
          cur_accum = code;
        cur_bits += n_bits;
        while (cur_bits >= 8) {
          accum[a_count++] = cur_accum & 255;
          if (a_count >= 254) {
            outStream.writeByte(a_count);
            outStream.writeBytesView(accum, 0, a_count);
            a_count = 0;
          }
          cur_accum >>= 8;
          cur_bits -= 8;
        }
        if (free_ent > maxcode || clear_flg) {
          if (clear_flg) {
            n_bits = g_init_bits;
            maxcode = (1 << n_bits) - 1;
            clear_flg = false;
          } else {
            ++n_bits;
            maxcode = n_bits === BITS ? 1 << n_bits : (1 << n_bits) - 1;
          }
        }
        if (code == EOFCode) {
          while (cur_bits > 0) {
            accum[a_count++] = cur_accum & 255;
            if (a_count >= 254) {
              outStream.writeByte(a_count);
              outStream.writeBytesView(accum, 0, a_count);
              a_count = 0;
            }
            cur_accum >>= 8;
            cur_bits -= 8;
          }
          if (a_count > 0) {
            outStream.writeByte(a_count);
            outStream.writeBytesView(accum, 0, a_count);
            a_count = 0;
          }
        }
      }
    }
    var lzwEncode_default = lzwEncode;
    function rgb888_to_rgb565(r, g, b) {
      return r << 8 & 63488 | g << 2 & 992 | b >> 3;
    }
    function rgba8888_to_rgba4444(r, g, b, a) {
      return r >> 4 | g & 240 | (b & 240) << 4 | (a & 240) << 8;
    }
    function rgb888_to_rgb444(r, g, b) {
      return r >> 4 << 8 | g & 240 | b >> 4;
    }
    function clamp(value, min, max) {
      return value < min ? min : value > max ? max : value;
    }
    function sqr(value) {
      return value * value;
    }
    function find_nn(bins, idx, hasAlpha) {
      var nn = 0;
      var err = 1e100;
      const bin1 = bins[idx];
      const n1 = bin1.cnt;
      const wa = bin1.ac;
      const wr = bin1.rc;
      const wg = bin1.gc;
      const wb = bin1.bc;
      for (var i = bin1.fw; i != 0; i = bins[i].fw) {
        const bin = bins[i];
        const n2 = bin.cnt;
        const nerr2 = n1 * n2 / (n1 + n2);
        if (nerr2 >= err)
          continue;
        var nerr = 0;
        if (hasAlpha) {
          nerr += nerr2 * sqr(bin.ac - wa);
          if (nerr >= err)
            continue;
        }
        nerr += nerr2 * sqr(bin.rc - wr);
        if (nerr >= err)
          continue;
        nerr += nerr2 * sqr(bin.gc - wg);
        if (nerr >= err)
          continue;
        nerr += nerr2 * sqr(bin.bc - wb);
        if (nerr >= err)
          continue;
        err = nerr;
        nn = i;
      }
      bin1.err = err;
      bin1.nn = nn;
    }
    function create_bin() {
      return {
        ac: 0,
        rc: 0,
        gc: 0,
        bc: 0,
        cnt: 0,
        nn: 0,
        fw: 0,
        bk: 0,
        tm: 0,
        mtm: 0,
        err: 0
      };
    }
    function create_bin_list(data, format) {
      const bincount = format === "rgb444" ? 4096 : 65536;
      const bins = new Array(bincount);
      const size = data.length;
      if (format === "rgba4444") {
        for (let i = 0; i < size; ++i) {
          const color = data[i];
          const a = color >> 24 & 255;
          const b = color >> 16 & 255;
          const g = color >> 8 & 255;
          const r = color & 255;
          const index = rgba8888_to_rgba4444(r, g, b, a);
          let bin = index in bins ? bins[index] : bins[index] = create_bin();
          bin.rc += r;
          bin.gc += g;
          bin.bc += b;
          bin.ac += a;
          bin.cnt++;
        }
      } else if (format === "rgb444") {
        for (let i = 0; i < size; ++i) {
          const color = data[i];
          const b = color >> 16 & 255;
          const g = color >> 8 & 255;
          const r = color & 255;
          const index = rgb888_to_rgb444(r, g, b);
          let bin = index in bins ? bins[index] : bins[index] = create_bin();
          bin.rc += r;
          bin.gc += g;
          bin.bc += b;
          bin.cnt++;
        }
      } else {
        for (let i = 0; i < size; ++i) {
          const color = data[i];
          const b = color >> 16 & 255;
          const g = color >> 8 & 255;
          const r = color & 255;
          const index = rgb888_to_rgb565(r, g, b);
          let bin = index in bins ? bins[index] : bins[index] = create_bin();
          bin.rc += r;
          bin.gc += g;
          bin.bc += b;
          bin.cnt++;
        }
      }
      return bins;
    }
    function quantize3(rgba, maxColors, opts = {}) {
      const {
        format = "rgb565",
        clearAlpha = true,
        clearAlphaColor = 0,
        clearAlphaThreshold = 0,
        oneBitAlpha = false
      } = opts;
      if (!rgba || !rgba.buffer) {
        throw new Error("quantize() expected RGBA Uint8Array data");
      }
      if (!(rgba instanceof Uint8Array) && !(rgba instanceof Uint8ClampedArray)) {
        throw new Error("quantize() expected RGBA Uint8Array data");
      }
      const data = new Uint32Array(rgba.buffer);
      let useSqrt = opts.useSqrt !== false;
      const hasAlpha = format === "rgba4444";
      const bins = create_bin_list(data, format);
      const bincount = bins.length;
      const bincountMinusOne = bincount - 1;
      const heap = new Uint32Array(bincount + 1);
      var maxbins = 0;
      for (var i = 0; i < bincount; ++i) {
        const bin = bins[i];
        if (bin != null) {
          var d = 1 / bin.cnt;
          if (hasAlpha)
            bin.ac *= d;
          bin.rc *= d;
          bin.gc *= d;
          bin.bc *= d;
          bins[maxbins++] = bin;
        }
      }
      if (sqr(maxColors) / maxbins < 0.022) {
        useSqrt = false;
      }
      var i = 0;
      for (; i < maxbins - 1; ++i) {
        bins[i].fw = i + 1;
        bins[i + 1].bk = i;
        if (useSqrt)
          bins[i].cnt = Math.sqrt(bins[i].cnt);
      }
      if (useSqrt)
        bins[i].cnt = Math.sqrt(bins[i].cnt);
      var h, l, l2;
      for (i = 0; i < maxbins; ++i) {
        find_nn(bins, i, false);
        var err = bins[i].err;
        for (l = ++heap[0]; l > 1; l = l2) {
          l2 = l >> 1;
          if (bins[h = heap[l2]].err <= err)
            break;
          heap[l] = h;
        }
        heap[l] = i;
      }
      var extbins = maxbins - maxColors;
      for (i = 0; i < extbins; ) {
        var tb;
        for (; ; ) {
          var b1 = heap[1];
          tb = bins[b1];
          if (tb.tm >= tb.mtm && bins[tb.nn].mtm <= tb.tm)
            break;
          if (tb.mtm == bincountMinusOne)
            b1 = heap[1] = heap[heap[0]--];
          else {
            find_nn(bins, b1, false);
            tb.tm = i;
          }
          var err = bins[b1].err;
          for (l = 1; (l2 = l + l) <= heap[0]; l = l2) {
            if (l2 < heap[0] && bins[heap[l2]].err > bins[heap[l2 + 1]].err)
              l2++;
            if (err <= bins[h = heap[l2]].err)
              break;
            heap[l] = h;
          }
          heap[l] = b1;
        }
        var nb = bins[tb.nn];
        var n1 = tb.cnt;
        var n2 = nb.cnt;
        var d = 1 / (n1 + n2);
        if (hasAlpha)
          tb.ac = d * (n1 * tb.ac + n2 * nb.ac);
        tb.rc = d * (n1 * tb.rc + n2 * nb.rc);
        tb.gc = d * (n1 * tb.gc + n2 * nb.gc);
        tb.bc = d * (n1 * tb.bc + n2 * nb.bc);
        tb.cnt += nb.cnt;
        tb.mtm = ++i;
        bins[nb.bk].fw = nb.fw;
        bins[nb.fw].bk = nb.bk;
        nb.mtm = bincountMinusOne;
      }
      let palette = [];
      var k = 0;
      for (i = 0; ; ++k) {
        let r = clamp(Math.round(bins[i].rc), 0, 255);
        let g = clamp(Math.round(bins[i].gc), 0, 255);
        let b = clamp(Math.round(bins[i].bc), 0, 255);
        let a = 255;
        if (hasAlpha) {
          a = clamp(Math.round(bins[i].ac), 0, 255);
          if (oneBitAlpha) {
            const threshold = typeof oneBitAlpha === "number" ? oneBitAlpha : 127;
            a = a <= threshold ? 0 : 255;
          }
          if (clearAlpha && a <= clearAlphaThreshold) {
            r = g = b = clearAlphaColor;
            a = 0;
          }
        }
        const color = hasAlpha ? [r, g, b, a] : [r, g, b];
        const exists = existsInPalette(palette, color);
        if (!exists)
          palette.push(color);
        if ((i = bins[i].fw) == 0)
          break;
      }
      return palette;
    }
    function existsInPalette(palette, color) {
      for (let i = 0; i < palette.length; i++) {
        const p = palette[i];
        let matchesRGB = p[0] === color[0] && p[1] === color[1] && p[2] === color[2];
        let matchesAlpha = p.length >= 4 && color.length >= 4 ? p[3] === color[3] : true;
        if (matchesRGB && matchesAlpha)
          return true;
      }
      return false;
    }
    function euclideanDistanceSquared(a, b) {
      var sum = 0;
      var n;
      for (n = 0; n < a.length; n++) {
        const dx = a[n] - b[n];
        sum += dx * dx;
      }
      return sum;
    }
    function roundStep(byte, step) {
      return step > 1 ? Math.round(byte / step) * step : byte;
    }
    function prequantize(rgba, { roundRGB = 5, roundAlpha = 10, oneBitAlpha = null } = {}) {
      const data = new Uint32Array(rgba.buffer);
      for (let i = 0; i < data.length; i++) {
        const color = data[i];
        let a = color >> 24 & 255;
        let b = color >> 16 & 255;
        let g = color >> 8 & 255;
        let r = color & 255;
        a = roundStep(a, roundAlpha);
        if (oneBitAlpha) {
          const threshold = typeof oneBitAlpha === "number" ? oneBitAlpha : 127;
          a = a <= threshold ? 0 : 255;
        }
        r = roundStep(r, roundRGB);
        g = roundStep(g, roundRGB);
        b = roundStep(b, roundRGB);
        data[i] = a << 24 | b << 16 | g << 8 | r << 0;
      }
    }
    function applyPalette3(rgba, palette, format = "rgb565") {
      if (!rgba || !rgba.buffer) {
        throw new Error("quantize() expected RGBA Uint8Array data");
      }
      if (!(rgba instanceof Uint8Array) && !(rgba instanceof Uint8ClampedArray)) {
        throw new Error("quantize() expected RGBA Uint8Array data");
      }
      if (palette.length > 256) {
        throw new Error("applyPalette() only works with 256 colors or less");
      }
      const data = new Uint32Array(rgba.buffer);
      const length = data.length;
      const bincount = format === "rgb444" ? 4096 : 65536;
      const index = new Uint8Array(length);
      const cache = new Array(bincount);
      const hasAlpha = format === "rgba4444";
      if (format === "rgba4444") {
        for (let i = 0; i < length; i++) {
          const color = data[i];
          const a = color >> 24 & 255;
          const b = color >> 16 & 255;
          const g = color >> 8 & 255;
          const r = color & 255;
          const key = rgba8888_to_rgba4444(r, g, b, a);
          const idx = key in cache ? cache[key] : cache[key] = nearestColorIndexRGBA(r, g, b, a, palette);
          index[i] = idx;
        }
      } else {
        const rgb888_to_key = format === "rgb444" ? rgb888_to_rgb444 : rgb888_to_rgb565;
        for (let i = 0; i < length; i++) {
          const color = data[i];
          const b = color >> 16 & 255;
          const g = color >> 8 & 255;
          const r = color & 255;
          const key = rgb888_to_key(r, g, b);
          const idx = key in cache ? cache[key] : cache[key] = nearestColorIndexRGB(r, g, b, palette);
          index[i] = idx;
        }
      }
      return index;
    }
    function nearestColorIndexRGBA(r, g, b, a, palette) {
      let k = 0;
      let mindist = 1e100;
      for (let i = 0; i < palette.length; i++) {
        const px2 = palette[i];
        const a2 = px2[3];
        let curdist = sqr2(a2 - a);
        if (curdist > mindist)
          continue;
        const r2 = px2[0];
        curdist += sqr2(r2 - r);
        if (curdist > mindist)
          continue;
        const g2 = px2[1];
        curdist += sqr2(g2 - g);
        if (curdist > mindist)
          continue;
        const b2 = px2[2];
        curdist += sqr2(b2 - b);
        if (curdist > mindist)
          continue;
        mindist = curdist;
        k = i;
      }
      return k;
    }
    function nearestColorIndexRGB(r, g, b, palette) {
      let k = 0;
      let mindist = 1e100;
      for (let i = 0; i < palette.length; i++) {
        const px2 = palette[i];
        const r2 = px2[0];
        let curdist = sqr2(r2 - r);
        if (curdist > mindist)
          continue;
        const g2 = px2[1];
        curdist += sqr2(g2 - g);
        if (curdist > mindist)
          continue;
        const b2 = px2[2];
        curdist += sqr2(b2 - b);
        if (curdist > mindist)
          continue;
        mindist = curdist;
        k = i;
      }
      return k;
    }
    function snapColorsToPalette(palette, knownColors, threshold = 5) {
      if (!palette.length || !knownColors.length)
        return;
      const paletteRGB = palette.map((p) => p.slice(0, 3));
      const thresholdSq = threshold * threshold;
      const dim = palette[0].length;
      for (let i = 0; i < knownColors.length; i++) {
        let color = knownColors[i];
        if (color.length < dim) {
          color = [color[0], color[1], color[2], 255];
        } else if (color.length > dim) {
          color = color.slice(0, 3);
        } else {
          color = color.slice();
        }
        const r = nearestColorIndexWithDistance(paletteRGB, color.slice(0, 3), euclideanDistanceSquared);
        const idx = r[0];
        const distanceSq = r[1];
        if (distanceSq > 0 && distanceSq <= thresholdSq) {
          palette[idx] = color;
        }
      }
    }
    function sqr2(a) {
      return a * a;
    }
    function nearestColorIndex(colors, pixel, distanceFn = euclideanDistanceSquared) {
      let minDist = Infinity;
      let minDistIndex = -1;
      for (let j = 0; j < colors.length; j++) {
        const paletteColor = colors[j];
        const dist = distanceFn(pixel, paletteColor);
        if (dist < minDist) {
          minDist = dist;
          minDistIndex = j;
        }
      }
      return minDistIndex;
    }
    function nearestColorIndexWithDistance(colors, pixel, distanceFn = euclideanDistanceSquared) {
      let minDist = Infinity;
      let minDistIndex = -1;
      for (let j = 0; j < colors.length; j++) {
        const paletteColor = colors[j];
        const dist = distanceFn(pixel, paletteColor);
        if (dist < minDist) {
          minDist = dist;
          minDistIndex = j;
        }
      }
      return [minDistIndex, minDist];
    }
    function nearestColor(colors, pixel, distanceFn = euclideanDistanceSquared) {
      return colors[nearestColorIndex(colors, pixel, distanceFn)];
    }
    function GIFEncoder3(opt = {}) {
      const { initialCapacity = 4096, auto = true } = opt;
      const stream = createStream(initialCapacity);
      const HSIZE = 5003;
      const accum = new Uint8Array(256);
      const htab = new Int32Array(HSIZE);
      const codetab = new Int32Array(HSIZE);
      let hasInit = false;
      return {
        reset() {
          stream.reset();
          hasInit = false;
        },
        finish() {
          stream.writeByte(constants_default.trailer);
        },
        bytes() {
          return stream.bytes();
        },
        bytesView() {
          return stream.bytesView();
        },
        get buffer() {
          return stream.buffer;
        },
        get stream() {
          return stream;
        },
        writeHeader,
        writeFrame(index, width, height, opts = {}) {
          const {
            transparent = false,
            transparentIndex = 0,
            delay = 0,
            palette = null,
            repeat = 0,
            colorDepth = 8,
            dispose = -1
          } = opts;
          let first = false;
          if (auto) {
            if (!hasInit) {
              first = true;
              writeHeader();
              hasInit = true;
            }
          } else {
            first = Boolean(opts.first);
          }
          width = Math.max(0, Math.floor(width));
          height = Math.max(0, Math.floor(height));
          if (first) {
            if (!palette) {
              throw new Error("First frame must include a { palette } option");
            }
            encodeLogicalScreenDescriptor(stream, width, height, palette, colorDepth);
            encodeColorTable(stream, palette);
            if (repeat >= 0) {
              encodeNetscapeExt(stream, repeat);
            }
          }
          const delayTime = Math.round(delay / 10);
          encodeGraphicControlExt(stream, dispose, delayTime, transparent, transparentIndex);
          const useLocalColorTable = Boolean(palette) && !first;
          encodeImageDescriptor(stream, width, height, useLocalColorTable ? palette : null);
          if (useLocalColorTable)
            encodeColorTable(stream, palette);
          encodePixels(stream, index, width, height, colorDepth, accum, htab, codetab);
        }
      };
      function writeHeader() {
        writeUTFBytes(stream, "GIF89a");
      }
    }
    function encodeGraphicControlExt(stream, dispose, delay, transparent, transparentIndex) {
      stream.writeByte(33);
      stream.writeByte(249);
      stream.writeByte(4);
      if (transparentIndex < 0) {
        transparentIndex = 0;
        transparent = false;
      }
      var transp, disp;
      if (!transparent) {
        transp = 0;
        disp = 0;
      } else {
        transp = 1;
        disp = 2;
      }
      if (dispose >= 0) {
        disp = dispose & 7;
      }
      disp <<= 2;
      const userInput = 0;
      stream.writeByte(0 | disp | userInput | transp);
      writeUInt16(stream, delay);
      stream.writeByte(transparentIndex || 0);
      stream.writeByte(0);
    }
    function encodeLogicalScreenDescriptor(stream, width, height, palette, colorDepth = 8) {
      const globalColorTableFlag = 1;
      const sortFlag = 0;
      const globalColorTableSize = colorTableSize(palette.length) - 1;
      const fields = globalColorTableFlag << 7 | colorDepth - 1 << 4 | sortFlag << 3 | globalColorTableSize;
      const backgroundColorIndex = 0;
      const pixelAspectRatio = 0;
      writeUInt16(stream, width);
      writeUInt16(stream, height);
      stream.writeBytes([fields, backgroundColorIndex, pixelAspectRatio]);
    }
    function encodeNetscapeExt(stream, repeat) {
      stream.writeByte(33);
      stream.writeByte(255);
      stream.writeByte(11);
      writeUTFBytes(stream, "NETSCAPE2.0");
      stream.writeByte(3);
      stream.writeByte(1);
      writeUInt16(stream, repeat);
      stream.writeByte(0);
    }
    function encodeColorTable(stream, palette) {
      const colorTableLength = 1 << colorTableSize(palette.length);
      for (let i = 0; i < colorTableLength; i++) {
        let color = [0, 0, 0];
        if (i < palette.length) {
          color = palette[i];
        }
        stream.writeByte(color[0]);
        stream.writeByte(color[1]);
        stream.writeByte(color[2]);
      }
    }
    function encodeImageDescriptor(stream, width, height, localPalette) {
      stream.writeByte(44);
      writeUInt16(stream, 0);
      writeUInt16(stream, 0);
      writeUInt16(stream, width);
      writeUInt16(stream, height);
      if (localPalette) {
        const interlace = 0;
        const sorted = 0;
        const palSize = colorTableSize(localPalette.length) - 1;
        stream.writeByte(128 | interlace | sorted | 0 | palSize);
      } else {
        stream.writeByte(0);
      }
    }
    function encodePixels(stream, index, width, height, colorDepth = 8, accum, htab, codetab) {
      lzwEncode_default(width, height, index, colorDepth, stream, accum, htab, codetab);
    }
    function writeUInt16(stream, short) {
      stream.writeByte(short & 255);
      stream.writeByte(short >> 8 & 255);
    }
    function writeUTFBytes(stream, text) {
      for (var i = 0; i < text.length; i++) {
        stream.writeByte(text.charCodeAt(i));
      }
    }
    function colorTableSize(length) {
      return Math.max(Math.ceil(Math.log2(length)), 1);
    }
    var src_default = GIFEncoder3;
  }
});

// src/bot/index.ts
var index_exports = {};
__export(index_exports, {
  SLASH_COMMANDS_DATA: () => SLASH_COMMANDS_DATA,
  startBot: () => startBot
});
module.exports = __toCommonJS(index_exports);
var import_dotenv = __toESM(require("dotenv"));

// src/bot/client.ts
var import_discord = require("discord.js");
function createBotClient() {
  return new import_discord.Client({
    intents: [
      import_discord.GatewayIntentBits.Guilds,
      import_discord.GatewayIntentBits.GuildMessages,
      import_discord.GatewayIntentBits.MessageContent,
      import_discord.GatewayIntentBits.GuildMessageReactions,
      import_discord.GatewayIntentBits.GuildMembers
    ],
    partials: [
      import_discord.Partials.Message,
      import_discord.Partials.Channel,
      import_discord.Partials.Reaction,
      import_discord.Partials.User,
      import_discord.Partials.GuildMember
    ]
  });
}

// src/bot/events/ready.ts
var import_discord5 = require("discord.js");

// src/lib/prisma.ts
var import_client = require("@prisma/client");
var prisma = global.prisma || new import_client.PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
});
if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

// src/bot/commands/index.ts
var import_discord3 = require("discord.js");
var import_crypto = __toESM(require("crypto"));

// src/bot/services/imageGenerator.ts
var import_canvas = require("@napi-rs/canvas");
var gifencModule = __toESM(require_gifenc());
var GIFEncoder2 = gifencModule.GIFEncoder || gifencModule.default;
var quantize2 = gifencModule.quantize;
var applyPalette2 = gifencModule.applyPalette;
function validateImageUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, reason: "Only HTTP and HTTPS image URLs are supported." };
    }
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0" || hostname === "::1" || hostname === "169.254.169.254" || // AWS/GCP/Azure instance metadata
    hostname.endsWith(".internal") || hostname.endsWith(".local") || hostname.endsWith(".onion")) {
      return { valid: false, reason: "Access to private or local network addresses is prohibited." };
    }
    const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const ipMatch = hostname.match(ipv4Regex);
    if (ipMatch) {
      const first = parseInt(ipMatch[1], 10);
      const second = parseInt(ipMatch[2], 10);
      if (first === 10 || first === 127 || first === 172 && second >= 16 && second <= 31 || first === 192 && second === 168 || first === 169 && second === 254) {
        return { valid: false, reason: "Private network IP addresses are not permitted." };
      }
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: "Invalid URL format." };
  }
}
async function fetchSafeImageBuffer(urlStr, maxSizeBytes = 8 * 1024 * 1024) {
  const check = validateImageUrl(urlStr);
  if (!check.valid) {
    throw new Error(check.reason || "Invalid or untrusted image URL.");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1e4);
  try {
    const res = await fetch(urlStr, {
      signal: controller.signal,
      headers: {
        "User-Agent": "AuraTamil-Bot/1.0 (+https://discord.gg)",
        Accept: "image/png,image/jpeg,image/webp,image/gif,*/*"
      }
    });
    if (!res.ok) {
      throw new Error(`Failed to download image (HTTP ${res.status}: ${res.statusText}).`);
    }
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (!contentType.startsWith("image/")) {
      throw new Error(`URL did not return an image (Content-Type: ${contentType || "unknown"}).`);
    }
    const contentLength = parseInt(res.headers.get("content-length") || "0", 10);
    if (contentLength > maxSizeBytes) {
      throw new Error(`Image size exceeds the 8 MB maximum limit.`);
    }
    const arrayBuf = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (buffer.length > maxSizeBytes) {
      throw new Error(`Image size exceeds the 8 MB maximum limit.`);
    }
    return buffer;
  } finally {
    clearTimeout(timeout);
  }
}
async function makeImageIntoGif(imageBuffer, style = "pulse") {
  const img = await (0, import_canvas.loadImage)(imageBuffer);
  const targetMax = 380;
  let targetWidth = img.width;
  let targetHeight = img.height;
  if (targetWidth > targetMax || targetHeight > targetMax) {
    if (targetWidth > targetHeight) {
      targetHeight = Math.round(targetHeight / targetWidth * targetMax);
      targetWidth = targetMax;
    } else {
      targetWidth = Math.round(targetWidth / targetHeight * targetMax);
      targetHeight = targetMax;
    }
  }
  targetWidth = targetWidth % 2 === 0 ? targetWidth : targetWidth + 1;
  targetHeight = targetHeight % 2 === 0 ? targetHeight : targetHeight + 1;
  const frameCount = 12;
  const frameDelay = 85;
  const gif = GIFEncoder2();
  const canvas = (0, import_canvas.createCanvas)(targetWidth, targetHeight);
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < frameCount; i++) {
    const progress = i / frameCount;
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.fillStyle = "#0c0a14";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    if (style === "zoom") {
      const scale = 1 + Math.sin(progress * Math.PI) * 0.08;
      const w = targetWidth * scale;
      const h = targetHeight * scale;
      const x = (targetWidth - w) / 2;
      const y = (targetHeight - h) / 2;
      ctx.save();
      ctx.drawImage(img, x, y, w, h);
      ctx.restore();
      const grad = ctx.createRadialGradient(
        targetWidth / 2,
        targetHeight / 2,
        targetWidth * 0.35,
        targetWidth / 2,
        targetHeight / 2,
        targetWidth * 0.55
      );
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(124, 58, 237, 0.45)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    } else if (style === "glow" || style === "pulse") {
      const glowIntensity = Math.sin(progress * Math.PI * 2);
      const blur = 10 + Math.abs(glowIntensity) * 14;
      const glowColor = glowIntensity > 0 ? "rgba(147, 51, 234, 0.75)" : "rgba(239, 68, 68, 0.75)";
      const pad = 8;
      ctx.drawImage(img, pad, pad, targetWidth - pad * 2, targetHeight - pad * 2);
      ctx.save();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 3;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = blur;
      ctx.strokeRect(pad, pad, targetWidth - pad * 2, targetHeight - pad * 2);
      ctx.restore();
    } else if (style === "scanline") {
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const scanY = Math.floor(progress * targetHeight);
      const scanGrad = ctx.createLinearGradient(0, scanY - 20, 0, scanY + 20);
      scanGrad.addColorStop(0, "rgba(168, 85, 247, 0)");
      scanGrad.addColorStop(0.5, "rgba(239, 68, 68, 0.55)");
      scanGrad.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 20, targetWidth, 40);
      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      for (let y = 0; y < targetHeight; y += 4) {
        ctx.fillRect(0, y, targetWidth, 1);
      }
    }
    const { data } = ctx.getImageData(0, 0, targetWidth, targetHeight);
    const palette = quantize2(data, 256);
    const index = applyPalette2(data, palette);
    gif.writeFrame(index, targetWidth, targetHeight, { palette, delay: frameDelay });
  }
  gif.finish();
  return Buffer.from(gif.bytes());
}
function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let currentLine = "";
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}
async function generateQuoteCard(options) {
  const width = 1024;
  const height = 537;
  const canvas = (0, import_canvas.createCanvas)(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);
  let avatarImg = null;
  let avBuffer = options.avatarBuffer;
  if (!avBuffer && options.avatarUrl) {
    try {
      avBuffer = await fetchSafeImageBuffer(options.avatarUrl);
    } catch {
    }
  }
  if (avBuffer) {
    try {
      avatarImg = await (0, import_canvas.loadImage)(avBuffer);
    } catch {
      avatarImg = null;
    }
  }
  let textCenterX = width / 2;
  let maxTextWidth = 580;
  if (avatarImg) {
    const scale = height / avatarImg.height;
    const avWidth = Math.round(avatarImg.width * scale);
    ctx.drawImage(avatarImg, 0, 0, avWidth, height);
    const fadeStart = Math.min(200, avWidth * 0.42);
    const fadeEnd = Math.min(480, Math.max(avWidth, 380));
    const grad = ctx.createLinearGradient(fadeStart, 0, fadeEnd, 0);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(0.3, "rgba(0, 0, 0, 0.4)");
    grad.addColorStop(0.65, "rgba(0, 0, 0, 0.82)");
    grad.addColorStop(0.9, "rgba(0, 0, 0, 0.98)");
    grad.addColorStop(1, "#000000");
    ctx.fillStyle = grad;
    ctx.fillRect(fadeStart, 0, width - fadeStart, height);
    ctx.fillStyle = "#000000";
    ctx.fillRect(fadeEnd, 0, width - fadeEnd, height);
    const topVignette = ctx.createLinearGradient(0, 0, 0, 50);
    topVignette.addColorStop(0, "rgba(0, 0, 0, 0.5)");
    topVignette.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topVignette;
    ctx.fillRect(0, 0, fadeEnd, 50);
    const botVignette = ctx.createLinearGradient(0, height - 50, 0, height);
    botVignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    botVignette.addColorStop(1, "rgba(0, 0, 0, 0.5)");
    ctx.fillStyle = botVignette;
    ctx.fillRect(0, height - 50, fadeEnd, 50);
    textCenterX = (fadeEnd + width) / 2;
    maxTextWidth = Math.min(520, width - fadeEnd - 50);
  }
  const cleanText = options.text.trim();
  let fontSize = 42;
  if (cleanText.length > 250) fontSize = 22;
  else if (cleanText.length > 140) fontSize = 26;
  else if (cleanText.length > 80) fontSize = 32;
  else if (cleanText.length > 35) fontSize = 38;
  ctx.font = `italic ${fontSize}px "Segoe Script", "Lucida Handwriting", "Brush Script MT", Georgia, cursive, serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  const lineHeight = fontSize * 1.4;
  const lines = wrapText(ctx, cleanText, maxTextWidth);
  const totalTextHeight = lines.length * lineHeight;
  const authorBlockHeight = 38;
  const startY = Math.max(80, (height - (totalTextHeight + authorBlockHeight)) / 2 + fontSize * 0.8);
  lines.forEach((line, index) => {
    ctx.fillText(line, textCenterX, startY + index * lineHeight);
  });
  const mentionHandle = options.authorTag?.replace(/^@+/, "").trim();
  let rawAuthor = options.author?.replace(/<@!?\d+>/g, "").replace(/^@+/, "").trim() || "";
  let displayAuthor = "";
  if (mentionHandle) {
    displayAuthor = `@${mentionHandle}`;
  } else if (rawAuthor) {
    const normalized = rawAuthor.normalize("NFKD").trim();
    displayAuthor = `@${normalized}`;
  } else {
    displayAuthor = "@Anonymous";
  }
  const authorY = startY + (lines.length - 1) * lineHeight + 48;
  ctx.font = '22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = "#E5E7EB";
  ctx.fillText(`- ${displayAuthor}`, textCenterX, authorY);
  let watermarkText = (options.serverName || "A U R A   T A M I L").normalize("NFKD").replace(/[^\x20-\x7E]/g, "").trim();
  if (!watermarkText) watermarkText = "A U R A   T A M I L";
  ctx.textAlign = "right";
  ctx.font = '14px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = "#555555";
  ctx.fillText(watermarkText, width - 25, height - 25);
  return canvas.toBuffer("image/png");
}
async function generateAnimatedQuoteCard(options) {
  const width = 800;
  const height = 420;
  const frameCount = 10;
  const frameDelay = 100;
  const canvas = (0, import_canvas.createCanvas)(width, height);
  const ctx = canvas.getContext("2d");
  const gif = GIFEncoder2();
  let avatarImg = null;
  let avBuffer = options.avatarBuffer;
  if (!avBuffer && options.avatarUrl) {
    try {
      avBuffer = await fetchSafeImageBuffer(options.avatarUrl);
    } catch {
    }
  }
  if (avBuffer) {
    try {
      avatarImg = await (0, import_canvas.loadImage)(avBuffer);
    } catch {
      avatarImg = null;
    }
  }
  let textCenterX = width / 2;
  let maxTextWidth = 460;
  let fadeEnd = 360;
  for (let f = 0; f < frameCount; f++) {
    const progress = f / frameCount;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);
    if (avatarImg) {
      const scale = height / avatarImg.height;
      const avWidth = Math.round(avatarImg.width * scale);
      ctx.drawImage(avatarImg, 0, 0, avWidth, height);
      const fadeStart = Math.min(150, avWidth * 0.42);
      fadeEnd = Math.min(380, Math.max(avWidth, 300));
      const grad = ctx.createLinearGradient(fadeStart, 0, fadeEnd, 0);
      grad.addColorStop(0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(0.35, "rgba(0, 0, 0, 0.45)");
      grad.addColorStop(0.7, "rgba(0, 0, 0, 0.85)");
      grad.addColorStop(1, "#000000");
      ctx.fillStyle = grad;
      ctx.fillRect(fadeStart, 0, width - fadeStart, height);
      ctx.fillStyle = "#000000";
      ctx.fillRect(fadeEnd, 0, width - fadeEnd, height);
      textCenterX = (fadeEnd + width) / 2;
      maxTextWidth = Math.min(420, width - fadeEnd - 40);
    }
    const pulse = Math.sin(progress * Math.PI * 2);
    const cleanText = options.text.trim();
    let fontSize = 34;
    if (cleanText.length > 200) fontSize = 18;
    else if (cleanText.length > 100) fontSize = 22;
    else if (cleanText.length > 40) fontSize = 28;
    ctx.font = `italic ${fontSize}px "Segoe Script", "Lucida Handwriting", "Brush Script MT", Georgia, cursive, serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    const lineHeight = fontSize * 1.4;
    const lines = wrapText(ctx, cleanText, maxTextWidth);
    const totalTextHeight = lines.length * lineHeight;
    const authorBlockHeight = 35;
    const startY = Math.max(60, (height - (totalTextHeight + authorBlockHeight)) / 2 + fontSize * 0.8);
    lines.forEach((line, index2) => {
      ctx.fillText(line, textCenterX, startY + index2 * lineHeight);
    });
    const mentionHandle = options.authorTag?.replace(/^@+/, "").trim();
    let rawAuthor = options.author?.replace(/<@!?\d+>/g, "").replace(/^@+/, "").trim() || "";
    let displayAuthor = "";
    if (mentionHandle) {
      displayAuthor = `@${mentionHandle}`;
    } else if (rawAuthor) {
      const normalized = rawAuthor.normalize("NFKD").trim();
      displayAuthor = `@${normalized}`;
    } else {
      displayAuthor = "@Anonymous";
    }
    const authorY = startY + (lines.length - 1) * lineHeight + 42;
    ctx.save();
    ctx.font = '18px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = pulse > 0 ? "#E5E7EB" : "#D1D5DB";
    ctx.shadowColor = pulse > 0 ? "rgba(168, 85, 247, 0.8)" : "rgba(239, 68, 68, 0.8)";
    ctx.shadowBlur = 4 + Math.abs(pulse) * 6;
    ctx.fillText(`- ${displayAuthor}`, textCenterX, authorY);
    ctx.restore();
    let watermarkText = (options.serverName || "A U R A   T A M I L").normalize("NFKD").replace(/[^\x20-\x7E]/g, "").trim();
    if (!watermarkText) watermarkText = "A U R A   T A M I L";
    ctx.textAlign = "right";
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = "#444444";
    ctx.fillText(watermarkText, width - 20, height - 20);
    const { data } = ctx.getImageData(0, 0, width, height);
    const palette = quantize2(data, 128);
    const index = applyPalette2(data, palette);
    gif.writeFrame(index, width, height, { palette, delay: frameDelay });
  }
  gif.finish();
  return Buffer.from(gif.bytes());
}

// src/bot/services/channelManager.ts
var import_discord2 = require("discord.js");
async function ensureAdminIdeasChannel(guild, announcement, title) {
  if (announcement.adminChannelId) {
    const existing = await guild.channels.fetch(announcement.adminChannelId).catch(() => null);
    if (existing) return existing;
  }
  const botMember = await guild.members.fetchMe().catch(() => null);
  const permissionOverwrites = [
    {
      id: guild.id,
      // @everyone role
      deny: [import_discord2.PermissionsBitField.Flags.ViewChannel]
    }
  ];
  if (botMember) {
    permissionOverwrites.push({
      id: botMember.id,
      allow: [
        import_discord2.PermissionsBitField.Flags.ViewChannel,
        import_discord2.PermissionsBitField.Flags.SendMessages,
        import_discord2.PermissionsBitField.Flags.EmbedLinks,
        import_discord2.PermissionsBitField.Flags.ManageChannels,
        import_discord2.PermissionsBitField.Flags.ReadMessageHistory
      ]
    });
  }
  if (guild.ownerId) {
    permissionOverwrites.push({
      id: guild.ownerId,
      allow: [
        import_discord2.PermissionsBitField.Flags.ViewChannel,
        import_discord2.PermissionsBitField.Flags.SendMessages,
        import_discord2.PermissionsBitField.Flags.ReadMessageHistory
      ]
    });
  }
  const adminRoles = guild.roles.cache.filter(
    (r) => r.permissions.has(import_discord2.PermissionsBitField.Flags.Administrator) || r.permissions.has(import_discord2.PermissionsBitField.Flags.ManageGuild)
  );
  for (const role of adminRoles.values()) {
    permissionOverwrites.push({
      id: role.id,
      allow: [
        import_discord2.PermissionsBitField.Flags.ViewChannel,
        import_discord2.PermissionsBitField.Flags.SendMessages,
        import_discord2.PermissionsBitField.Flags.ReadMessageHistory
      ]
    });
  }
  const cleanName = (title || announcement.title || "event-ideas").toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 80);
  const finalName = cleanName.startsWith("ideas-") ? `\u{1F512}-${cleanName}` : `\u{1F512}-ideas-${cleanName}`;
  const channel = await guild.channels.create({
    name: finalName,
    type: import_discord2.ChannelType.GuildText,
    topic: "Temporary private channel for announcement responses. Visible only to Admins and the Server Owner.",
    permissionOverwrites
  });
  await prisma.announcement.update({
    where: { id: announcement.id },
    data: { adminChannelId: channel.id }
  }).catch(() => null);
  const headerEmbed = new import_discord2.EmbedBuilder().setColor(16096779).setTitle("\u{1F512} Temporary Admin & Owner Response Log").setDescription(
    `This private channel was automatically created to log member responses for the announcement in <#${announcement.channelId}>.

\u2022 **Access:** Only Server Owner & Administrators have permission to view this channel.
\u2022 **Submissions:** Whenever a member clicks **[\u{1F4A1} Type Your Idea / Feedback]** on the announcement and submits the text field, their response will appear here in real time.

*When the event/collection is complete, click the red button below to close and delete this channel.*`
  ).setFooter({ text: "Paradox \u2022 Temporary Admin Log" }).setTimestamp();
  const headerRow = new import_discord2.ActionRowBuilder().addComponents(
    new import_discord2.ButtonBuilder().setCustomId(`delete_temp_channel_${announcement.id}`).setLabel("\u{1F5D1}\uFE0F Close & Delete Temporary Channel").setStyle(import_discord2.ButtonStyle.Danger)
  );
  await channel.send({ embeds: [headerEmbed], components: [headerRow] }).catch(() => null);
  return channel;
}

// src/lib/discord.ts
var DISCORD_API_ENDPOINT = "https://discord.com/api/v10";
var DISCORD_PERMISSIONS = {
  ADMINISTRATOR: BigInt(8),
  MANAGE_GUILD: BigInt(32),
  MANAGE_ROLES: BigInt(268435456),
  MANAGE_CHANNELS: BigInt(16),
  SEND_MESSAGES: BigInt(2048),
  EMBED_LINKS: BigInt(16384),
  ATTACH_FILES: BigInt(32768),
  READ_MESSAGE_HISTORY: BigInt(65536),
  ADD_REACTIONS: BigInt(64),
  VIEW_CHANNEL: BigInt(1024),
  MANAGE_MESSAGES: BigInt(8192)
};
var REQUIRED_BOT_PERMISSIONS = DISCORD_PERMISSIONS.VIEW_CHANNEL | DISCORD_PERMISSIONS.SEND_MESSAGES | DISCORD_PERMISSIONS.EMBED_LINKS | DISCORD_PERMISSIONS.ATTACH_FILES | DISCORD_PERMISSIONS.READ_MESSAGE_HISTORY | DISCORD_PERMISSIONS.ADD_REACTIONS | DISCORD_PERMISSIONS.MANAGE_ROLES | DISCORD_PERMISSIONS.MANAGE_MESSAGES;
function extractEmbedMentionsToContent(embedData, existingContent) {
  const parts = [];
  if (typeof embedData.title === "string") parts.push(embedData.title);
  if (typeof embedData.description === "string") parts.push(embedData.description);
  if (Array.isArray(embedData.fields)) {
    for (const f of embedData.fields) {
      if (f && typeof f === "object") {
        const field = f;
        if (typeof field.name === "string") parts.push(field.name);
        if (typeof field.value === "string") parts.push(field.value);
      }
    }
  }
  const combined = parts.join(" ");
  const foundMentions = /* @__PURE__ */ new Set();
  if (/@everyone\b/.test(combined)) foundMentions.add("@everyone");
  if (/@here\b/.test(combined)) foundMentions.add("@here");
  const roleMatches = combined.match(/<@&\d+>/g);
  if (roleMatches) {
    for (const r of roleMatches) foundMentions.add(r);
  }
  const baseContent = existingContent?.trim() || "";
  const missingMentions = Array.from(foundMentions).filter((m) => !baseContent.includes(m));
  if (missingMentions.length === 0) {
    return baseContent || void 0;
  }
  const prefix = missingMentions.join(" ");
  return baseContent ? `${prefix}
${baseContent}` : prefix;
}
var DISCORD_ACTIVITIES = {
  WATCH_TOGETHER: {
    id: "880218394199220274",
    name: "Watch Together (YouTube)",
    description: "Watch YouTube videos, movies, and playlists synchronized in HD with friends in VC.",
    emoji: "\u{1F37F}"
  },
  VPLAYER_TOGETHER: {
    id: "755600276941176913",
    name: "Watch Together (Official)",
    description: "Synchronized embedded video player inside Discord Voice Channel.",
    emoji: "\u{1F3AC}"
  },
  GARTIC_PHONE: {
    id: "1007373375591141447",
    name: "Gartic Phone",
    description: "The telephone game with voice and drawings.",
    emoji: "\u{1F3A8}"
  },
  PUTT_PARTY: {
    id: "945737671529947148",
    name: "Putt Party",
    description: "Multiplayer mini-golf tournament in voice chat.",
    emoji: "\u26F3"
  },
  POKER_NIGHT: {
    id: "755827207812677713",
    name: "Poker Night",
    description: "Texas Hold'em poker in voice channel.",
    emoji: "\u{1F0CF}"
  },
  CHESS_IN_THE_PARK: {
    id: "832012774040141894",
    name: "Chess in the Park",
    description: "Multiplayer chess board in voice channel.",
    emoji: "\u265F\uFE0F"
  }
};
async function createDiscordActivityInvite(channelId, applicationId, options) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken || botToken.startsWith("dummy_")) {
    throw new Error("Discord Bot token not configured or invalid.");
  }
  const response = await fetch(`${DISCORD_API_ENDPOINT}/channels/${channelId}/invites`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      max_age: options?.maxAge ?? 86400,
      // 24 hours
      max_uses: options?.maxUses ?? 0,
      // unlimited
      target_type: 2,
      // 2 = Embedded Application / Activity
      target_application_id: applicationId
    })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ message: response.statusText }));
    console.warn("[Discord:CreateActivityInvite] Error:", err);
    let msg = err.message || `Failed to create activity invite: ${response.status}`;
    if (err.code === 50013 || msg.includes("Missing Permissions")) {
      msg = "Missing Permissions: Paradox needs 'Create Instant Invite' and 'Use Embedded Activities' permissions in this voice channel.";
    }
    throw new Error(msg);
  }
  const data = await response.json();
  const code = data.code;
  const inviteUrl = `https://discord.gg/${code}`;
  return {
    code,
    inviteUrl,
    channelId,
    applicationId
  };
}
async function optimizeVoiceChannelForCinema(channelId, options) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken || botToken.startsWith("dummy_")) {
    throw new Error("Discord Bot token not configured or invalid.");
  }
  let currentBitrate = 64e3;
  let channelName = "voice-channel";
  let guildId = options?.guildId;
  try {
    const chRes = await fetch(`${DISCORD_API_ENDPOINT}/channels/${channelId}`, {
      headers: { Authorization: `Bot ${botToken}` }
    });
    if (chRes.ok) {
      const chData = await chRes.json();
      currentBitrate = chData.bitrate || 64e3;
      channelName = chData.name || "voice-channel";
      if (!guildId && chData.guild_id) {
        guildId = chData.guild_id;
      }
    }
  } catch {
  }
  let maxTierBitrate = 96e3;
  if (guildId) {
    try {
      const gRes = await fetch(`${DISCORD_API_ENDPOINT}/guilds/${guildId}`, {
        headers: { Authorization: `Bot ${botToken}` }
      });
      if (gRes.ok) {
        const gData = await gRes.json();
        const tier = gData.premium_tier || 0;
        if (tier === 3) maxTierBitrate = 384e3;
        else if (tier === 2) maxTierBitrate = 256e3;
        else if (tier === 1) maxTierBitrate = 128e3;
        else maxTierBitrate = 96e3;
      }
    } catch {
    }
  }
  const targetBitrate = options?.preferredBitrate ? Math.min(options.preferredBitrate, maxTierBitrate) : maxTierBitrate;
  const targetQualityMode = options?.videoQualityMode ?? 2;
  const patchRes = await fetch(`${DISCORD_API_ENDPOINT}/channels/${channelId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      bitrate: targetBitrate,
      video_quality_mode: targetQualityMode
    })
  });
  if (!patchRes.ok) {
    if (targetBitrate > 96e3) {
      const fallbackRes = await fetch(`${DISCORD_API_ENDPOINT}/channels/${channelId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bot ${botToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          bitrate: 96e3,
          video_quality_mode: targetQualityMode
        })
      });
      if (fallbackRes.ok) {
        return {
          channelId,
          name: channelName,
          oldBitrate: currentBitrate,
          newBitrate: 96e3,
          videoQualityMode: targetQualityMode,
          maxTierBitrate: 96e3
        };
      }
    }
    const err = await patchRes.json().catch(() => ({ message: patchRes.statusText }));
    console.warn("[Discord:OptimizeVoiceChannel] Error:", err);
    throw new Error(err.message || `Failed to optimize voice channel: ${patchRes.status}`);
  }
  return {
    channelId,
    name: channelName,
    oldBitrate: currentBitrate,
    newBitrate: targetBitrate,
    videoQualityMode: targetQualityMode,
    maxTierBitrate
  };
}
function buildBotAvatarUrls(guildId, userId, globalAvatarHash, guildAvatarHash) {
  const globalExt = globalAvatarHash?.startsWith("a_") ? "gif" : "png";
  const globalAvatarUrl = globalAvatarHash ? `https://cdn.discordapp.com/avatars/${userId}/${globalAvatarHash}.${globalExt}?size=256` : `https://cdn.discordapp.com/embed/avatars/0.png`;
  const guildExt = guildAvatarHash?.startsWith("a_") ? "gif" : "png";
  const guildAvatarUrl = guildAvatarHash ? `https://cdn.discordapp.com/guilds/${guildId}/users/${userId}/avatars/${guildAvatarHash}.${guildExt}?size=256` : null;
  return {
    globalAvatarUrl,
    guildAvatarUrl,
    displayAvatarUrl: guildAvatarUrl || globalAvatarUrl,
    hasCustomAvatar: Boolean(guildAvatarHash)
  };
}
async function imageUrlToDataUri(imageUrl) {
  const parsed = new URL(imageUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS image URLs are supported.");
  }
  const res = await fetch(imageUrl, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch image from URL (HTTP ${res.status}).`);
  }
  const contentType = res.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() || "";
  if (!contentType.startsWith("image/")) {
    throw new Error("The provided URL did not return a valid image file.");
  }
  const arrayBuffer = await res.arrayBuffer();
  if (arrayBuffer.byteLength > 8 * 1024 * 1024) {
    throw new Error("Image file is too large (max 8 MB for Discord avatars).");
  }
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return `data:${contentType};base64,${base64}`;
}
async function updateBotGuildProfile(guildId, options) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken || botToken.startsWith("dummy_")) {
    throw new Error("Discord bot token is not configured.");
  }
  const payload = {};
  if (options.avatarDataUri !== void 0) {
    payload.avatar = options.avatarDataUri;
  } else if (options.imageUrl) {
    payload.avatar = await imageUrlToDataUri(options.imageUrl);
  }
  if (options.nick !== void 0) {
    const trimmedNick = options.nick?.trim() || null;
    if (trimmedNick && trimmedNick.length > 32) {
      throw new Error("Server nickname must be 32 characters or fewer.");
    }
    payload.nick = trimmedNick;
  }
  if (Object.keys(payload).length === 0) {
    throw new Error("No avatar or nickname changes were provided.");
  }
  const res = await fetch(`${DISCORD_API_ENDPOINT}/guilds/${guildId}/members/@me`, {
    method: "PATCH",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ message: res.statusText }));
    console.error(`[updateBotGuildProfile] Discord error ${res.status}:`, errBody);
    throw new Error(errBody.message || `Discord API rejected update (HTTP ${res.status}).`);
  }
  const updated = await res.json();
  const userId = updated.user?.id || "";
  const globalAvatarHash = updated.user?.avatar || null;
  const guildAvatarHash = updated.avatar || null;
  const urls = buildBotAvatarUrls(guildId, userId, globalAvatarHash, guildAvatarHash);
  return {
    id: userId,
    username: updated.user?.username || "Paradox",
    nick: updated.nick ?? null,
    guildAvatarHash,
    globalAvatarHash,
    ...urls
  };
}
var ROLE_COLOR_PRESETS = {
  red: 15548997,
  crimson: 14423100,
  orange: 16347926,
  gold: 16705372,
  yellow: 16436245,
  green: 5763719,
  emerald: 1096065,
  cyan: 440020,
  teal: 1357990,
  blue: 3900150,
  blurple: 5793266,
  indigo: 6514417,
  purple: 11032055,
  violet: 9133302,
  pink: 15418782,
  magenta: 14239471,
  white: 16777215,
  silver: 10070709,
  black: 65793
};
function parseRoleColorInt(input) {
  if (!input) return null;
  const trimmed = input.trim().toLowerCase();
  if (ROLE_COLOR_PRESETS[trimmed] !== void 0) {
    return ROLE_COLOR_PRESETS[trimmed];
  }
  const hex = trimmed.replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return parseInt(hex, 16);
  }
  return null;
}
async function createGuildRoleWithStyle(guildId, options) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken || botToken.startsWith("dummy_")) {
    throw new Error("Discord bot token is not configured.");
  }
  const warnings = [];
  let iconDataUri = null;
  if (options.iconUrl) {
    try {
      iconDataUri = await imageUrlToDataUri(options.iconUrl);
    } catch (err) {
      warnings.push(`Could not load role image: ${err.message}`);
    }
  }
  const buildPayload = (includeEnhancedColors, includeIcon) => {
    const body = {
      name: options.name.slice(0, 100),
      color: options.primaryColor,
      hoist: Boolean(options.hoist),
      mentionable: Boolean(options.mentionable)
    };
    if (includeEnhancedColors) {
      if (options.style === "GRADIENT") {
        body.colors = {
          primary_color: options.primaryColor,
          secondary_color: options.secondaryColor ?? options.primaryColor
        };
      } else if (options.style === "HOLOGRAPHIC") {
        body.colors = {
          primary_color: 11127295,
          secondary_color: 16759788,
          tertiary_color: 16761760
        };
        body.color = 11127295;
      } else {
        body.colors = {
          primary_color: options.primaryColor
        };
      }
    }
    if (includeIcon && iconDataUri) {
      body.icon = iconDataUri;
    } else if (includeIcon && options.unicodeEmoji) {
      body.unicode_emoji = options.unicodeEmoji;
    }
    return body;
  };
  let useEnhancedColors = options.style !== "SOLID";
  let useIcon = Boolean(iconDataUri || options.unicodeEmoji);
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${DISCORD_API_ENDPOINT}/guilds/${guildId}/roles`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(buildPayload(useEnhancedColors, useIcon))
    });
    if (res.ok) {
      const role = await res.json();
      return { role, warnings };
    }
    const errBody = await res.json().catch(() => ({ message: res.statusText }));
    const errText = JSON.stringify(errBody).toLowerCase();
    if (useEnhancedColors && (errText.includes("colors") || errText.includes("enhanced") || res.status === 400 || res.status === 403)) {
      useEnhancedColors = false;
      warnings.push(
        "This server does not have Discord's Enhanced Role Styles (Gradient/Holographic) unlocked, so the role was created with the primary solid color."
      );
      continue;
    }
    if (useIcon && (errText.includes("icon") || errText.includes("unicode_emoji") || errText.includes("boost") || res.status === 400 || res.status === 403)) {
      useIcon = false;
      warnings.push(
        "Role icons/emojis require Server Boost Level 2 (ROLE_ICONS) on Discord, so the role was created without an icon."
      );
      continue;
    }
    throw new Error(errBody.message || `Discord API failed to create role (HTTP ${res.status}).`);
  }
  throw new Error("Failed to create role after fallback attempts.");
}
function parseMassRoleInput(rawText, forcedStyle = "AUTO") {
  if (!rawText || !rawText.trim()) return [];
  const normalized = rawText.replace(/(#[0-9a-fA-F]{6})\s+(?=[^#\s,][^,\n;]*,)/g, "$1\n").replace(/;/g, "\n");
  const lines = normalized.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const entries = [];
  for (const line of lines) {
    const parts = line.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) continue;
    const name = parts[0].slice(0, 100);
    if (!name) continue;
    const c1 = parts[1] ? parseRoleColorInt(parts[1]) : null;
    const c2 = parts[2] ? parseRoleColorInt(parts[2]) : null;
    const primaryColor = c1 ?? 5793266;
    let style = "SOLID";
    if (forcedStyle !== "AUTO") {
      style = forcedStyle;
    } else if (c2 !== null) {
      style = "GRADIENT";
    } else {
      style = "SOLID";
    }
    const secondaryColor = style === "GRADIENT" ? c2 ?? primaryColor : null;
    entries.push({
      name,
      style,
      primaryColor,
      secondaryColor
    });
  }
  return entries;
}
async function executeMassRoleCreation(guildId, entries, options) {
  const created = [];
  const failed = [];
  const warningSet = /* @__PURE__ */ new Set();
  const batch = entries.slice(0, 50);
  for (const entry of batch) {
    try {
      const { role, warnings } = await createGuildRoleWithStyle(guildId, {
        name: entry.name,
        style: entry.style,
        primaryColor: entry.primaryColor,
        secondaryColor: entry.secondaryColor,
        hoist: options?.hoist ?? false,
        mentionable: options?.mentionable ?? false
      });
      created.push({
        id: role.id,
        name: role.name,
        color: role.color
      });
      for (const w of warnings) {
        warningSet.add(w);
      }
      await new Promise((r) => setTimeout(r, 250));
    } catch (err) {
      failed.push({
        name: entry.name,
        reason: err?.message || "Unknown error"
      });
    }
  }
  return {
    created,
    failed,
    warnings: Array.from(warningSet)
  };
}

// src/bot/commands/index.ts
var SLASH_COMMANDS_DATA = [
  new import_discord3.SlashCommandBuilder().setName("help").setDescription("Explore Paradox commands, features, and dashboard link"),
  new import_discord3.SlashCommandBuilder().setName("ping").setDescription("Check bot latency and gateway connection"),
  new import_discord3.SlashCommandBuilder().setName("dashboard").setDescription("Get a direct link to this server's web companion dashboard"),
  new import_discord3.SlashCommandBuilder().setName("roles").setDescription("List active visual role decks and reaction roles for this server"),
  new import_discord3.SlashCommandBuilder().setName("serverinfo").setDescription("Display server statistics and bot permission health"),
  // 1. Specialist: Reaction Roles Command (with Multi-Mode Logic & Prerequisites)
  new import_discord3.SlashCommandBuilder().setName("reactionrole").setDescription("Specialist: Manage emoji reaction roles with custom mode logic").addSubcommand(
    (sub) => sub.setName("add").setDescription("Add an emoji reaction role with specialized mode logic").addStringOption(
      (opt) => opt.setName("message_id").setDescription("The Discord Message ID").setRequired(true)
    ).addStringOption(
      (opt) => opt.setName("emoji").setDescription("The emoji trigger (e.g. \u2B50, \u{1F3AE})").setRequired(true)
    ).addRoleOption(
      (opt) => opt.setName("role").setDescription("The role to grant upon reacting").setRequired(true)
    ).addStringOption(
      (opt) => opt.setName("mode").setDescription("Role Assignment Logic").addChoices(
        { name: "Toggle (Normal claim & unclaim)", value: "TOGGLE" },
        { name: "Unique (Radio single-choice in this group)", value: "UNIQUE" },
        { name: "Verify (One-time claim only, locks in)", value: "VERIFY" },
        { name: "Reversed (Opt-out / removes role)", value: "REVERSED" }
      )
    ).addRoleOption(
      (opt) => opt.setName("required_role").setDescription("Prerequisite role needed to claim this role")
    ).addChannelOption(
      (opt) => opt.setName("channel").setDescription("The channel containing the message (defaults to current)").addChannelTypes(import_discord3.ChannelType.GuildText, import_discord3.ChannelType.GuildAnnouncement)
    ).addStringOption(
      (opt) => opt.setName("description").setDescription("Perk description displayed on claim")
    ).addStringOption(
      (opt) => opt.setName("badge_url").setDescription("Custom badge image/sticker icon URL")
    ).addStringOption(
      (opt) => opt.setName("celebration_gif").setDescription("Animated celebration GIF URL on claim")
    )
  ).addSubcommand(
    (sub) => sub.setName("remove").setDescription("Remove an existing reaction role mapping").addStringOption(
      (opt) => opt.setName("message_id").setDescription("The Discord Message ID").setRequired(true)
    ).addStringOption(
      (opt) => opt.setName("emoji").setDescription("The emoji trigger to remove").setRequired(true)
    )
  ).addSubcommand(
    (sub) => sub.setName("list").setDescription("List all reaction roles configured in this server")
  ).addSubcommand(
    (sub) => sub.setName("clean").setDescription("Clean up deleted roles or deleted message mappings")
  ).addSubcommand(
    (sub) => sub.setName("setmode").setDescription("Change role selection mode for all roles on a message").addStringOption(
      (opt) => opt.setName("message_id").setDescription("The Discord Message ID").setRequired(true)
    ).addStringOption(
      (opt) => opt.setName("mode").setDescription("Role Assignment Logic").setRequired(true).addChoices(
        { name: "Unique (Radio single-choice, auto-swaps)", value: "UNIQUE" },
        { name: "Onetime (Verify / one-time claim only)", value: "VERIFY" },
        { name: "Multirole (Free toggle, select multiple)", value: "TOGGLE" },
        { name: "Reversed (Opt-out / removes role)", value: "REVERSED" }
      )
    )
  ).addSubcommand(
    (sub) => sub.setName("restrict").setDescription("Set a prerequisite role restriction on a mapped role").addStringOption(
      (opt) => opt.setName("message_id").setDescription("The Discord Message ID").setRequired(true)
    ).addRoleOption(
      (opt) => opt.setName("role").setDescription("The role to restrict").setRequired(true)
    ).addRoleOption(
      (opt) => opt.setName("required_role").setDescription("The prerequisite role needed").setRequired(true)
    )
  ).addSubcommand(
    (sub) => sub.setName("unrestrict").setDescription("Remove prerequisite requirement from a role on a message").addStringOption(
      (opt) => opt.setName("message_id").setDescription("The Discord Message ID").setRequired(true)
    ).addRoleOption(
      (opt) => opt.setName("role").setDescription("The role to unrestrict").setRequired(true)
    )
  ).addSubcommand(
    (sub) => sub.setName("delete_deck").setDescription("Delete an entire role deck and all its role mappings").addStringOption(
      (opt) => opt.setName("message_id").setDescription("The Discord Message ID").setRequired(true)
    ).addBooleanOption(
      (opt) => opt.setName("delete_message").setDescription("Also delete the message from the Discord channel?")
    )
  ).addSubcommand(
    (sub) => sub.setName("purge").setDescription("Delete ALL reaction role mappings and decks for this server").addBooleanOption(
      (opt) => opt.setName("delete_messages").setDescription("Also delete associated messages from Discord?")
    )
  ),
  // 2. Specialist: Visual Role Deck Command (Interactive Clickable Buttons & Animated GIF Header)
  new import_discord3.SlashCommandBuilder().setName("roledeck").setDescription("Specialist: Deploy interactive Visual Role Deck with buttons and banner GIF").addStringOption(
    (opt) => opt.setName("title").setDescription("Title for the role panel").setRequired(true)
  ).addRoleOption(
    (opt) => opt.setName("role1").setDescription("First role to include").setRequired(true)
  ).addStringOption(
    (opt) => opt.setName("emoji1").setDescription("Emoji for first role (e.g. \u{1F3AE})").setRequired(true)
  ).addRoleOption((opt) => opt.setName("role2").setDescription("Second role (optional)")).addStringOption((opt) => opt.setName("emoji2").setDescription("Emoji for second role")).addRoleOption((opt) => opt.setName("role3").setDescription("Third role (optional)")).addStringOption((opt) => opt.setName("emoji3").setDescription("Emoji for third role")).addStringOption(
    (opt) => opt.setName("mode").setDescription("Role selection behavior").addChoices(
      { name: "Unique (Pick one only, automatically swaps)", value: "UNIQUE" },
      { name: "Toggle (Normal select / unselect)", value: "TOGGLE" },
      { name: "Verify (One-time claim only)", value: "VERIFY" }
    )
  ).addRoleOption(
    (opt) => opt.setName("required_role").setDescription("Prerequisite role needed to claim roles in this deck")
  ).addStringOption(
    (opt) => opt.setName("banner_gif").setDescription("Header banner image or animated GIF URL")
  ).addStringOption(
    (opt) => opt.setName("description").setDescription("Description text above buttons")
  ).addChannelOption(
    (opt) => opt.setName("channel").setDescription("Destination channel (defaults to current)").addChannelTypes(import_discord3.ChannelType.GuildText, import_discord3.ChannelType.GuildAnnouncement)
  ),
  // 3. Specialist: Social Video Fixer Command
  new import_discord3.SlashCommandBuilder().setName("videofix").setDescription("Specialist: Social Video Embed Fixer (Twitter, TikTok, Instagram, Reddit, Bluesky, Threads)").addSubcommand(
    (sub) => sub.setName("status").setDescription("Check video fixer status, supported providers, and settings")
  ).addSubcommand(
    (sub) => sub.setName("toggle").setDescription("Enable or disable video fixer server-wide")
  ).addSubcommand(
    (sub) => sub.setName("ignore").setDescription("Mute/unmute video fixing in a specific channel").addChannelOption(
      (opt) => opt.setName("channel").setDescription("Target channel").setRequired(true).addChannelTypes(import_discord3.ChannelType.GuildText)
    )
  ).addSubcommand(
    (sub) => sub.setName("deletebutton").setDescription("Toggle the author \u{1F5D1}\uFE0F Dismiss button on fixed previews").addBooleanOption(
      (opt) => opt.setName("enabled").setDescription("Show dismiss button?").setRequired(true)
    )
  ),
  // 4. Rich Embed Publisher & Editor
  new import_discord3.SlashCommandBuilder().setName("embed").setDescription("Create or edit a rich Discord embed in any channel").addChannelOption(
    (opt) => opt.setName("channel").setDescription("Destination channel").setRequired(true).addChannelTypes(import_discord3.ChannelType.GuildText, import_discord3.ChannelType.GuildAnnouncement)
  ).addStringOption(
    (opt) => opt.setName("title").setDescription("Embed title").setRequired(true)
  ).addStringOption(
    (opt) => opt.setName("description").setDescription("Embed description text").setRequired(true)
  ).addStringOption(
    (opt) => opt.setName("message_id").setDescription("Message ID to edit (leave blank to post a new embed)")
  ).addStringOption(
    (opt) => opt.setName("color").setDescription("Hex color (e.g. #5865F2, #57F287, #ED4245)")
  ).addStringOption(
    (opt) => opt.setName("image").setDescription("Large banner image or GIF URL")
  ).addStringOption(
    (opt) => opt.setName("thumbnail").setDescription("Small top-right thumbnail icon URL")
  ),
  // 5. AURA Feature 1: Clickable Server Invite Embed
  new import_discord3.SlashCommandBuilder().setName("postinvite").setDescription("Post a stylish server invite embed with native preview").addStringOption(
    (opt) => opt.setName("custom_message").setDescription("Custom message or tagline for the invite embed")
  ).addChannelOption(
    (opt) => opt.setName("channel").setDescription("Channel to post the invite into (defaults to current channel)").addChannelTypes(import_discord3.ChannelType.GuildText, import_discord3.ChannelType.GuildAnnouncement)
  ).addStringOption(
    (opt) => opt.setName("invite_url").setDescription("Override custom invite URL (e.g. https://discord.gg/yourcode)")
  ),
  // 6. AURA Feature 2: Make It a GIF
  new import_discord3.SlashCommandBuilder().setName("gif").setDescription("Convert a static image into an animated GIF with neon effects").addAttachmentOption(
    (opt) => opt.setName("image").setDescription("Upload a static image to animate (PNG, JPG, WEBP)")
  ).addStringOption(
    (opt) => opt.setName("url").setDescription("Or provide a direct image URL to animate")
  ).addStringOption(
    (opt) => opt.setName("style").setDescription("Animation aesthetic style").addChoices(
      { name: "Neon Pulse (Purple & Crimson)", value: "pulse" },
      { name: "Cinematic Zoom", value: "zoom" },
      { name: "Cyber Scanline", value: "scanline" }
    )
  ),
  // 7. AURA Feature 3: Make It a Quote (Photo Quote with User Avatar & Message)
  new import_discord3.SlashCommandBuilder().setName("quote").setDescription("Turn a message or text into an AURA photo quote with the user's avatar").addStringOption(
    (opt) => opt.setName("quote").setDescription("Quote text to display (or leave blank if providing message ID/link)")
  ).addStringOption(
    (opt) => opt.setName("message").setDescription("Discord Message ID or Link to quote directly")
  ).addUserOption(
    (opt) => opt.setName("user").setDescription("User whose photo and name to quote")
  ).addStringOption(
    (opt) => opt.setName("author").setDescription("Author or speaker name override")
  ).addAttachmentOption(
    (opt) => opt.setName("background").setDescription("Optional custom background image attachment")
  ),
  // 8. AURA Feature 4: Animated Quote
  new import_discord3.SlashCommandBuilder().setName("animatedquote").setDescription("Generate an animated glowing quote card GIF with user photo").addStringOption(
    (opt) => opt.setName("quote").setDescription("Quote text to display (or leave blank if providing message ID/link)")
  ).addStringOption(
    (opt) => opt.setName("message").setDescription("Discord Message ID or Link to quote directly")
  ).addUserOption(
    (opt) => opt.setName("user").setDescription("User whose photo and name to quote")
  ).addStringOption(
    (opt) => opt.setName("author").setDescription("Author or speaker name override")
  ).addAttachmentOption(
    (opt) => opt.setName("background").setDescription("Optional custom background image attachment")
  ),
  // 9. Context Menu: Right-Click Any Message -> Apps -> "Quote Message"
  new import_discord3.ContextMenuCommandBuilder().setName("Quote Message").setType(import_discord3.ApplicationCommandType.Message),
  // 10. Typable / Interactive Announcement with Discussion Thread
  new import_discord3.SlashCommandBuilder().setName("announce").setDescription("Broadcast an announcement with an optional discussion thread for typing ideas").setDefaultMemberPermissions(import_discord3.PermissionsBitField.Flags.ManageGuild).addChannelOption(
    (opt) => opt.setName("channel").setDescription("Target channel for the announcement").setRequired(true)
  ).addStringOption(
    (opt) => opt.setName("message").setDescription("Announcement message text").setRequired(true)
  ).addBooleanOption(
    (opt) => opt.setName("allow_typing").setDescription("Create a discussion thread and idea button for members to type below")
  ).addStringOption(
    (opt) => opt.setName("thread_title").setDescription("Title for the discussion thread (e.g. \u{1F4AC} Event Ideas)")
  ).addStringOption(
    (opt) => opt.setName("mention").setDescription("Audience mention to ping").addChoices(
      { name: "None", value: "NONE" },
      { name: "@everyone", value: "EVERYONE" },
      { name: "@here", value: "HERE" }
    )
  ).addAttachmentOption(
    (opt) => opt.setName("image").setDescription("Optional Image or animated GIF file to attach with the announcement")
  ).addStringOption(
    (opt) => opt.setName("image_url").setDescription("Optional direct Image or GIF URL to attach with the announcement")
  ).addStringOption(
    (opt) => opt.setName("poll_question").setDescription("Optional Poll question to attach to this announcement")
  ).addStringOption(
    (opt) => opt.setName("poll_options").setDescription("Poll choices separated by | (e.g. Yes | No | Maybe) \u2014 up to 10")
  ).addIntegerOption(
    (opt) => opt.setName("poll_duration").setDescription("Poll duration in hours (1 to 768, default: 24)").setMinValue(1).setMaxValue(768)
  ).addBooleanOption(
    (opt) => opt.setName("poll_multiselect").setDescription("Allow members to pick multiple poll options (default: false)")
  ),
  // 11. Watch Movie / VC Cinema Launcher (No Quality Loss)
  new import_discord3.SlashCommandBuilder().setName("watch").setDescription("Launch synchronized movie or YouTube player in VC with uncapped high-def video quality").addStringOption(
    (opt) => opt.setName("activity").setDescription("Video Activity or Player to launch in Voice Channel").addChoices(
      { name: "\u{1F37F} YouTube Together (Synced HD Player)", value: "WATCH_TOGETHER" },
      { name: "\u{1F3AC} Watch Together (Embedded VPlayer)", value: "VPLAYER_TOGETHER" },
      { name: "\u{1F3A8} Gartic Phone (Drawing & Laughs)", value: "GARTIC_PHONE" },
      { name: "\u265F\uFE0F Chess in the Park", value: "CHESS_IN_THE_PARK" },
      { name: "\u26F3 Putt Party (Mini-Golf)", value: "PUTT_PARTY" },
      { name: "\u{1F0CF} Poker Night (Texas Hold'em)", value: "POKER_NIGHT" }
    )
  ).addChannelOption(
    (opt) => opt.setName("channel").setDescription("Target voice channel (defaults to your current voice channel)").addChannelTypes(import_discord3.ChannelType.GuildVoice, import_discord3.ChannelType.GuildStageVoice)
  ).addBooleanOption(
    (opt) => opt.setName("optimize_quality").setDescription("Automatically boost voice channel bitrate to max tier and lock Full Video Quality")
  ),
  // 12. Voice Channel Cinema Mode Optimizer
  new import_discord3.SlashCommandBuilder().setName("cinema").setDescription("Boost voice channel bitrate & video quality mode to maximum + cinema streaming guide").addChannelOption(
    (opt) => opt.setName("channel").setDescription("Target voice channel (defaults to your current voice channel)").addChannelTypes(import_discord3.ChannelType.GuildVoice, import_discord3.ChannelType.GuildStageVoice)
  ).addIntegerOption(
    (opt) => opt.setName("bitrate").setDescription("Target audio/video bitrate in kbps (up to server tier limit)").addChoices(
      { name: "384 kbps (Tier 3 Cinema Master Quality)", value: 384e3 },
      { name: "256 kbps (Tier 2 Ultra Quality)", value: 256e3 },
      { name: "128 kbps (Tier 1 High Definition)", value: 128e3 },
      { name: "96 kbps (Standard Server Maximum)", value: 96e3 }
    )
  ),
  // 13. Server-Specific Bot Avatar (PFP) & Nickname
  new import_discord3.SlashCommandBuilder().setName("setpfp").setDescription("Change Paradox's profile picture (logo) or nickname for this specific server").setDefaultMemberPermissions(import_discord3.PermissionsBitField.Flags.ManageGuild).addAttachmentOption(
    (opt) => opt.setName("image").setDescription("Upload a new logo image or GIF for this server")
  ).addStringOption(
    (opt) => opt.setName("image_url").setDescription("Direct image or GIF URL for Paradox's logo in this server")
  ).addStringOption(
    (opt) => opt.setName("nickname").setDescription("Optional server nickname for Paradox (leave blank to keep current)")
  ).addBooleanOption(
    (opt) => opt.setName("reset").setDescription("Reset Paradox's logo back to default in this server")
  ),
  // 14. Create Styled Role (Solid, 2-Color Gradient, Holographic + Role Icon)
  new import_discord3.SlashCommandBuilder().setName("makerole").setDescription("Create a new server role with Solid, 2-Color Gradient, or Holographic style and optional icon").setDefaultMemberPermissions(import_discord3.PermissionsBitField.Flags.ManageRoles).addStringOption(
    (opt) => opt.setName("name").setDescription("Name of the role to create").setRequired(true)
  ).addStringOption(
    (opt) => opt.setName("style").setDescription("Role color style").setRequired(true).addChoices(
      { name: "\u{1F3A8} Solid (Single Color)", value: "SOLID" },
      { name: "\u{1F308} Gradient (2 Colors)", value: "GRADIENT" },
      { name: "\u2728 Holographic (Iridescent)", value: "HOLOGRAPHIC" }
    )
  ).addStringOption(
    (opt) => opt.setName("color").setDescription("Primary hex color or name (e.g. #FF5733, blurple, gold, pink, cyan)")
  ).addStringOption(
    (opt) => opt.setName("color2").setDescription("Second hex color or name for Gradient style (e.g. #5865F2, purple, blue)")
  ).addAttachmentOption(
    (opt) => opt.setName("image").setDescription("Role icon image (PNG/JPG/WEBP/GIF \u2014 requires Boost Level 2)")
  ).addStringOption(
    (opt) => opt.setName("image_url").setDescription("Direct image URL for role icon (requires Boost Level 2)")
  ).addStringOption(
    (opt) => opt.setName("unicode_emoji").setDescription("Optional unicode emoji for role icon (e.g. \u{1F451})")
  ).addBooleanOption(
    (opt) => opt.setName("hoist").setDescription("Display role members separately in the member list")
  ).addBooleanOption(
    (opt) => opt.setName("mentionable").setDescription("Allow anyone to @mention this role")
  ),
  // 15. Mass Create Roles from Text / List
  new import_discord3.SlashCommandBuilder().setName("massrole").setDescription("Create many roles at once from text like: Role Name, #Color1, #Color2").setDefaultMemberPermissions(import_discord3.PermissionsBitField.Flags.ManageRoles).addStringOption(
    (opt) => opt.setName("roles").setDescription("Paste role lines (e.g. Cotton Candy, #FF9A9E, #FECFEF) or leave blank for multi-line popup")
  ).addAttachmentOption(
    (opt) => opt.setName("file").setDescription("Optional .txt or .csv file containing your role list")
  ).addStringOption(
    (opt) => opt.setName("style").setDescription("Role color style (Auto = 2 colors -> Gradient, 1 color -> Solid)").addChoices(
      { name: "\u26A1 Auto-Detect (2 colors = Gradient, 1 = Solid)", value: "AUTO" },
      { name: "\u{1F308} Force Gradient (2 Colors)", value: "GRADIENT" },
      { name: "\u{1F3A8} Force Solid (1 Color)", value: "SOLID" },
      { name: "\u2728 Force Holographic", value: "HOLOGRAPHIC" }
    )
  ).addBooleanOption(
    (opt) => opt.setName("hoist").setDescription("Display all created roles separately in the member list")
  ).addBooleanOption(
    (opt) => opt.setName("mentionable").setDescription("Allow anyone to @mention these roles")
  )
];
async function resolveMessageFromInput(channel, input) {
  if (!input) return null;
  const trimmed = input.trim();
  const linkMatch = trimmed.match(/discord\.com\/channels\/\d+\/(\d+)\/(\d+)/);
  if (linkMatch) {
    const chId = linkMatch[1];
    const msgId = linkMatch[2];
    try {
      const ch = await channel.guild.channels.fetch(chId).catch(() => null);
      if (ch && "messages" in ch) {
        return await ch.messages.fetch(msgId).catch(() => null);
      }
    } catch {
    }
  }
  if (/^\d{17,20}$/.test(trimmed)) {
    try {
      return await channel.messages.fetch(trimmed).catch(() => null);
    } catch {
    }
  }
  return null;
}
async function resolveMentionsToNames(text, guild) {
  if (!text) return text;
  let res = text;
  const userMentions = Array.from(res.matchAll(/<@!?(\d+)>/g));
  for (const m of userMentions) {
    const id = m[1];
    let name = null;
    if (guild) {
      const member = guild.members.cache.get(id) || await guild.members.fetch(id).catch(() => null);
      name = member?.displayName || member?.user?.globalName || member?.user?.username || null;
    }
    if (!name && guild?.client) {
      const user = await guild.client.users.fetch(id).catch(() => null);
      name = user?.globalName || user?.username || null;
    }
    res = res.replace(m[0], `@${name || "User"}`);
  }
  if (guild) {
    res = res.replace(/<#(\d+)>/g, (full, id) => {
      const ch = guild.channels.cache.get(id);
      return ch ? `#${ch.name}` : full;
    });
    res = res.replace(/<@&(\d+)>/g, (full, id) => {
      const role = guild.roles.cache.get(id);
      return role ? `@${role.name}` : full;
    });
  }
  return res;
}
async function handleSlashCommand(interaction) {
  const { commandName, guildId, guild, client, memberPermissions } = interaction;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const isManager = memberPermissions?.has(import_discord3.PermissionsBitField.Flags.ManageGuild) || memberPermissions?.has(import_discord3.PermissionsBitField.Flags.Administrator);
  if (commandName === "ping") {
    const ping = client.ws.ping;
    const embed = new import_discord3.EmbedBuilder().setColor(5763719).setTitle("\u{1F3D3} Pong!").setDescription(`Gateway WebSocket Latency: **${ping}ms**`).setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }
  if (commandName === "help") {
    const config = guildId ? await prisma.guildConfig.findUnique({ where: { id: guildId } }).catch(() => null) : null;
    const prefix = config?.prefix || "$";
    const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle("\u{1F916} Paradox Specialist Bot \u2014 Features & Commands").setDescription(
      `Paradox is a dual-specialist bot built for **Visual Role Decks & Reaction Roles** and **High-Performance Social Video Link Fixes**.

Command Prefix: \`${prefix}\` | Slash Commands: \`/\``
    ).addFields(
      {
        name: "\u{1F3AD} 1. Visual Role Decks & Reaction Roles Specialist",
        value: `\`/reactionrole add\` \u2014 Configure reaction role with custom modes (\`TOGGLE\`, \`UNIQUE\`, \`VERIFY\`, \`REVERSED\`)
\`/reactionrole remove\` \u2014 Delete reaction role
\`/reactionrole clean\` \u2014 Purge deleted message/role records
\`/roledeck\` \u2014 Deploy visual card with clickable buttons & animated banner GIF
\`${prefix}rr add <msgId> <emoji> <@role> [mode]\` \u2014 Quick text command`
      },
      {
        name: "\u{1F3A5} 2. Social Video Embed Fixer Specialist",
        value: `Supports: **X/Twitter**, **TikTok**, **Instagram Reels**, **Reddit**, **Bluesky**, **Threads**.
\`/videofix status\` \u2014 View fixer health & providers
\`/videofix toggle\` \u2014 Enable/disable server-wide
\`/videofix ignore\` \u2014 Mute in specific channels
\`/videofix deletebutton\` \u2014 Toggle \u{1F5D1}\uFE0F author dismiss button
\`${prefix}videofix toggle\` \u2014 Quick text toggle`
      },
      {
        name: "\u{1F4E2} 3. Embeds & Utilities",
        value: `\`/embed\` \u2014 Post rich embed messages
\`${prefix}prefix <newPrefix>\` \u2014 Change server prefix
\`/serverinfo\` \u2014 Server stats & bot role position
\`/dashboard\` \u2014 Web dashboard link`
      },
      {
        name: "\u2728 4. Creative & Community Tools",
        value: "`/postinvite [message] [channel] [url]` \u2014 Staff: Post branded invite embed & native preview\n`/gif <image|url> [style]` \u2014 Transform a static picture into an animated GIF\n`/quote <quote> [author] [background]` \u2014 Generate an AURA quote card image\n`/animatedquote <quote> [author] [background]` \u2014 Generate an animated glowing quote card GIF"
      },
      {
        name: "\u{1F3AC} 5. VC Cinema & Watch Party (Zero Quality Loss)",
        value: `\`/watch [activity] [channel]\` \u2014 Launch synchronized YouTube or Watch Together activity in VC
\`/cinema [channel] [bitrate]\` \u2014 Unlock maximum audio bitrate & Full Video Quality mode (Mode 2)
\`${prefix}watch [activity]\` \u2014 Instant 1-click watch party launcher in your VC
\`${prefix}cinema\` \u2014 Instant VC bitrate and video quality boost with black-screen fix guide`
      }
    ).setFooter({ text: "Paradox \u2022 Specialist Discord Bot" }).setTimestamp();
    const row = new import_discord3.ActionRowBuilder().addComponents(
      new import_discord3.ButtonBuilder().setLabel("Open Web Dashboard").setStyle(import_discord3.ButtonStyle.Link).setURL(guildId ? `${appUrl}/dashboard/${guildId}` : `${appUrl}/dashboard`)
    );
    return interaction.reply({ embeds: [embed], components: [row] });
  }
  if (commandName === "reactionrole") {
    if (!guild || !guildId) return interaction.reply({ content: "Must be used in a server.", ephemeral: true });
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === "list") {
      const mappings = await prisma.reactionRole.findMany({ where: { guildId } }).catch(() => []);
      if (mappings.length === 0) {
        return interaction.reply({
          content: "No reaction roles configured yet. Use `/reactionrole add` or `/roledeck`!",
          ephemeral: true
        });
      }
      const listText = mappings.map(
        (m) => `\u2022 ${m.emoji} **${m.roleName}** [Mode: \`${m.mode || "TOGGLE"}\`] in <#${m.channelId}> \u2014 Msg: \`${m.messageId}\``
      ).join("\n");
      const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle(`\u{1F3AD} Active Reaction Roles (${mappings.length})`).setDescription(listText).setTimestamp();
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
    if (!isManager) {
      return interaction.reply({
        content: "\u26D4 You need the **Manage Server** permission to configure reaction roles.",
        ephemeral: true
      });
    }
    if (subcommand === "clean") {
      const all = await prisma.reactionRole.findMany({ where: { guildId } });
      let purged = 0;
      for (const m of all) {
        const roleExists = guild.roles.cache.has(m.roleId);
        if (!roleExists) {
          await prisma.reactionRole.delete({ where: { id: m.id } });
          purged++;
        }
      }
      return interaction.reply({ content: `\u{1F9F9} Cleaned up **${purged}** orphaned role mapping(s).`, ephemeral: true });
    }
    if (subcommand === "add") {
      const messageId = interaction.options.getString("message_id", true).trim();
      const emoji = interaction.options.getString("emoji", true).trim();
      const role = interaction.options.getRole("role", true);
      const mode = interaction.options.getString("mode") || "TOGGLE";
      const requiredRole = interaction.options.getRole("required_role");
      const desc = interaction.options.getString("description");
      const badgeUrl = interaction.options.getString("badge_url");
      const celebrationGif = interaction.options.getString("celebration_gif");
      const targetChannel = interaction.options.getChannel("channel") || interaction.channel;
      if (!targetChannel) return interaction.reply({ content: "Invalid channel.", ephemeral: true });
      const botMember = await guild.members.fetchMe().catch(() => null);
      if (!botMember || !botMember.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles)) {
        return interaction.reply({ content: "\u274C Bot lacks **Manage Roles** permission.", ephemeral: true });
      }
      if (role.position >= botMember.roles.highest.position) {
        return interaction.reply({
          content: `\u274C Role Hierarchy Error: **${role.name}** is higher than or equal to the bot's role. Drag the bot's role above **${role.name}** in Server Settings.`,
          ephemeral: true
        });
      }
      if (role.managed) {
        return interaction.reply({ content: "\u274C Cannot assign managed / integration roles.", ephemeral: true });
      }
      try {
        const msg = await targetChannel.messages.fetch(messageId).catch(() => null);
        if (msg) await msg.react(emoji).catch(() => null);
      } catch {
      }
      await prisma.reactionRole.create({
        data: {
          guildId,
          channelId: targetChannel.id,
          messageId,
          emoji,
          roleId: role.id,
          roleName: role.name,
          description: desc || null,
          type: "REACTION",
          mode,
          requiredRoleId: requiredRole?.id || null,
          imageUrl: badgeUrl || null,
          confirmGif: celebrationGif || null
        }
      });
      const embed = new import_discord3.EmbedBuilder().setColor(5763719).setTitle("\u2705 Reaction Role Configured!").setDescription(
        `Reacting with ${emoji} on message \`${messageId}\` will assign **${role.name}**.

\u2022 **Mode:** \`${mode}\`
` + (requiredRole ? `\u2022 **Prerequisite:** Requires <@&${requiredRole.id}>
` : "") + (desc ? `\u2022 **Perks:** ${desc}` : "")
      ).setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }
    if (subcommand === "remove") {
      const messageId = interaction.options.getString("message_id", true).trim();
      const emoji = interaction.options.getString("emoji", true).trim();
      const deleted = await prisma.reactionRole.deleteMany({
        where: { guildId, messageId, emoji }
      });
      return interaction.reply({
        content: `\u2705 Removed ${deleted.count} mapping(s) for ${emoji} on message \`${messageId}\`.`,
        ephemeral: true
      });
    }
    if (subcommand === "setmode") {
      const messageId = interaction.options.getString("message_id", true).trim();
      const newMode = interaction.options.getString("mode", true);
      const updated = await prisma.reactionRole.updateMany({
        where: { guildId, messageId },
        data: { mode: newMode }
      });
      if (updated.count === 0) {
        return interaction.reply({
          content: `\u26A0\uFE0F No reaction roles found on message \`${messageId}\`.`,
          ephemeral: true
        });
      }
      return interaction.reply({
        content: `\u2705 Successfully updated **${updated.count}** role mapping(s) on message \`${messageId}\` to mode **\`${newMode}\`**!`
      });
    }
    if (subcommand === "restrict") {
      const messageId = interaction.options.getString("message_id", true).trim();
      const targetRole = interaction.options.getRole("role", true);
      const reqRole = interaction.options.getRole("required_role", true);
      const updated = await prisma.reactionRole.updateMany({
        where: { guildId, messageId, roleId: targetRole.id },
        data: { requiredRoleId: reqRole.id }
      });
      if (updated.count === 0) {
        return interaction.reply({
          content: `\u26A0\uFE0F No mapping found for role **${targetRole.name}** on message \`${messageId}\`.`,
          ephemeral: true
        });
      }
      return interaction.reply({
        content: `\u{1F512} **Restriction Enabled:** Members now require <@&${reqRole.id}> to claim **${targetRole.name}** on message \`${messageId}\`.`
      });
    }
    if (subcommand === "unrestrict") {
      const messageId = interaction.options.getString("message_id", true).trim();
      const targetRole = interaction.options.getRole("role", true);
      const updated = await prisma.reactionRole.updateMany({
        where: { guildId, messageId, roleId: targetRole.id },
        data: { requiredRoleId: null }
      });
      return interaction.reply({
        content: `\u{1F513} **Restriction Removed:** Anyone can now claim **${targetRole.name}** on message \`${messageId}\`.`
      });
    }
    if (subcommand === "delete_deck") {
      const messageId = interaction.options.getString("message_id", true).trim();
      const deleteMessage = interaction.options.getBoolean("delete_message") || false;
      const mappings = await prisma.reactionRole.findMany({
        where: { guildId, messageId }
      });
      if (mappings.length === 0) {
        return interaction.reply({
          content: `\u26A0\uFE0F No role deck found matching Message ID \`${messageId}\`.`,
          ephemeral: true
        });
      }
      const count = mappings.length;
      const channelId = mappings[0].channelId;
      if (deleteMessage && channelId) {
        try {
          const ch = await guild.channels.fetch(channelId).catch(() => null);
          if (ch && "messages" in ch) {
            const msg = await ch.messages.fetch(messageId).catch(() => null);
            if (msg) await msg.delete().catch(() => null);
          }
        } catch {
        }
      }
      await prisma.reactionRole.deleteMany({
        where: { guildId, messageId }
      });
      return interaction.reply({
        content: `\u{1F5D1}\uFE0F **Role Deck Deleted:** Removed all **${count}** role mapping(s) from message \`${messageId}\`${deleteMessage ? " and deleted the Discord message" : ""}!`
      });
    }
    if (subcommand === "purge") {
      const deleteMessages = interaction.options.getBoolean("delete_messages") || false;
      if (deleteMessages) {
        const distinctMessages = await prisma.reactionRole.findMany({
          where: { guildId },
          select: { channelId: true, messageId: true },
          distinct: ["channelId", "messageId"]
        });
        for (const m of distinctMessages) {
          if (m.channelId && m.messageId) {
            try {
              const ch = await guild.channels.fetch(m.channelId).catch(() => null);
              if (ch && "messages" in ch) {
                const msg = await ch.messages.fetch(m.messageId).catch(() => null);
                if (msg) await msg.delete().catch(() => null);
              }
            } catch {
            }
          }
        }
      }
      const deleted = await prisma.reactionRole.deleteMany({
        where: { guildId }
      });
      return interaction.reply({
        content: `\u{1F9F9} **Purge Complete:** Successfully deleted all **${deleted.count}** reaction role mappings and decks in this server${deleteMessages ? " and deleted their Discord messages" : ""}!`
      });
    }
  }
  if (commandName === "roledeck") {
    if (!guild || !guildId) return interaction.reply({ content: "Must be used in a server.", ephemeral: true });
    if (!isManager) return interaction.reply({ content: "\u26D4 You need the **Manage Server** permission.", ephemeral: true });
    const title = interaction.options.getString("title", true);
    const desc = interaction.options.getString("description") || "Click the buttons below to claim or remove roles:";
    const mode = interaction.options.getString("mode") || "TOGGLE";
    const requiredRole = interaction.options.getRole("required_role");
    const bannerGif = interaction.options.getString("banner_gif");
    const targetChannel = interaction.options.getChannel("channel") || interaction.channel;
    if (!targetChannel) return interaction.reply({ content: "Invalid channel.", ephemeral: true });
    const deckRoles = [];
    const r1 = interaction.options.getRole("role1", true);
    const e1 = interaction.options.getString("emoji1", true);
    deckRoles.push({ role: r1, emoji: e1 });
    const r2 = interaction.options.getRole("role2");
    const e2 = interaction.options.getString("emoji2");
    if (r2 && e2) deckRoles.push({ role: r2, emoji: e2 });
    const r3 = interaction.options.getRole("role3");
    const e3 = interaction.options.getString("emoji3");
    if (r3 && e3) deckRoles.push({ role: r3, emoji: e3 });
    const botMember = await guild.members.fetchMe().catch(() => null);
    if (!botMember || !botMember.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({ content: "\u274C Bot lacks **Manage Roles** permission.", ephemeral: true });
    }
    for (const item of deckRoles) {
      if (item.role.position >= botMember.roles.highest.position) {
        return interaction.reply({
          content: `\u274C Role Hierarchy Error: **${item.role.name}** is higher than or equal to the bot's role.`,
          ephemeral: true
        });
      }
    }
    const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle(`\u2728 ${title}`).setDescription(desc).setFooter({ text: `Paradox Role Deck \u2022 Mode: ${mode}` }).setTimestamp();
    if (bannerGif) embed.setImage(bannerGif);
    const row = new import_discord3.ActionRowBuilder();
    for (const item of deckRoles) {
      embed.addFields({
        name: `${item.emoji} ${item.role.name}`,
        value: "Click button below to toggle",
        inline: true
      });
      row.addComponents(
        new import_discord3.ButtonBuilder().setCustomId(`rr_role_${item.role.id}`).setLabel(item.role.name).setStyle(import_discord3.ButtonStyle.Primary)
      );
    }
    const sentMsg = await targetChannel.send({ embeds: [embed], components: [row] });
    for (const item of deckRoles) {
      await prisma.reactionRole.create({
        data: {
          guildId,
          channelId: targetChannel.id,
          messageId: sentMsg.id,
          emoji: item.emoji,
          roleId: item.role.id,
          roleName: item.role.name,
          type: "BUTTON",
          mode,
          requiredRoleId: requiredRole?.id || null,
          bannerUrl: bannerGif || null
        }
      });
    }
    return interaction.reply({
      content: `\u{1F389} Visual Role Deck deployed to <#${targetChannel.id}> with mode \`${mode}\`!`,
      ephemeral: true
    });
  }
  if (commandName === "videofix") {
    if (!guild || !guildId) return interaction.reply({ content: "Must be used in a server.", ephemeral: true });
    const subcommand = interaction.options.getSubcommand();
    const config = await prisma.guildConfig.findUnique({ where: { id: guildId } }).catch(() => null);
    if (subcommand === "status") {
      const enabled = config?.videoFixerEnabled ?? true;
      const deleteBtn = config?.videoFixerDeleteButton ?? true;
      let providers = ["twitter", "tiktok", "instagram", "reddit", "bluesky", "threads"];
      try {
        if (config?.videoFixerProviders) providers = JSON.parse(config.videoFixerProviders);
      } catch {
      }
      const embed = new import_discord3.EmbedBuilder().setColor(enabled ? 5763719 : 15548997).setTitle("\u{1F3A5} Specialist: Social Video Fixer Engine").setDescription(
        `Status: **${enabled ? "Active \u2705" : "Disabled \u274C"}**
Author Dismiss Button: **${deleteBtn ? "Enabled \u{1F5D1}\uFE0F" : "Disabled"}**`
      ).addFields({
        name: "Supported Platforms",
        value: providers.map((p) => `\u2022 **${p.toUpperCase()}**`).join("\n")
      }).setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }
    if (!isManager) return interaction.reply({ content: "\u26D4 You need **Manage Server** permission.", ephemeral: true });
    if (subcommand === "toggle") {
      const current = config?.videoFixerEnabled ?? true;
      const updated = await prisma.guildConfig.update({
        where: { id: guildId },
        data: { videoFixerEnabled: !current }
      });
      return interaction.reply({
        content: `\u{1F3A5} Video Fixer is now **${updated.videoFixerEnabled ? "Enabled \u2705" : "Disabled \u274C"}**!`
      });
    }
    if (subcommand === "deletebutton") {
      const enabled = interaction.options.getBoolean("enabled", true);
      await prisma.guildConfig.update({
        where: { id: guildId },
        data: { videoFixerDeleteButton: enabled }
      });
      return interaction.reply({
        content: `\u{1F5D1}\uFE0F Author Dismiss Button is now **${enabled ? "Enabled" : "Disabled"}**.`
      });
    }
    if (subcommand === "ignore") {
      const targetChannel = interaction.options.getChannel("channel", true);
      let ignored = [];
      try {
        if (config?.videoFixerIgnoredChannels) ignored = JSON.parse(config.videoFixerIgnoredChannels);
      } catch {
      }
      if (ignored.includes(targetChannel.id)) {
        ignored = ignored.filter((id) => id !== targetChannel.id);
        await prisma.guildConfig.update({
          where: { id: guildId },
          data: { videoFixerIgnoredChannels: JSON.stringify(ignored) }
        });
        return interaction.reply({ content: `\u2705 <#${targetChannel.id}> is now **unignored**.` });
      } else {
        ignored.push(targetChannel.id);
        await prisma.guildConfig.update({
          where: { id: guildId },
          data: { videoFixerIgnoredChannels: JSON.stringify(ignored) }
        });
        return interaction.reply({ content: `\u{1F507} <#${targetChannel.id}> is now **ignored**.` });
      }
    }
  }
  if (commandName === "embed") {
    if (!guild || !guildId) return interaction.reply({ content: "Must be used in a server.", ephemeral: true });
    if (!isManager) return interaction.reply({ content: "\u26D4 You need the **Manage Server** permission.", ephemeral: true });
    const targetChannel = interaction.options.getChannel("channel", true);
    const title = interaction.options.getString("title", true);
    const description = interaction.options.getString("description", true);
    const messageId = interaction.options.getString("message_id");
    const colorHex = interaction.options.getString("color") || "#5865F2";
    const image = interaction.options.getString("image");
    const thumbnail = interaction.options.getString("thumbnail");
    const embed = new import_discord3.EmbedBuilder().setTitle(title).setDescription(description).setTimestamp();
    try {
      embed.setColor(parseInt(colorHex.replace("#", ""), 16));
    } catch {
      embed.setColor(5793266);
    }
    if (image) embed.setImage(image);
    if (thumbnail) embed.setThumbnail(thumbnail);
    if (messageId && messageId.trim()) {
      const targetMsg = await targetChannel.messages.fetch(messageId.trim()).catch(() => null);
      if (!targetMsg) {
        return interaction.reply({
          content: `\u274C Could not find message \`${messageId.trim()}\` in <#${targetChannel.id}>. Make sure the message exists in this channel.`,
          ephemeral: true
        });
      }
      if (targetMsg.author.id !== client.user?.id) {
        return interaction.reply({
          content: `\u274C Paradox can only edit embed messages sent by Paradox itself.`,
          ephemeral: true
        });
      }
      await targetMsg.edit({ embeds: [embed] });
      return interaction.reply({
        content: `\u2705 Successfully edited embed for message \`${messageId.trim()}\` in <#${targetChannel.id}>!`,
        ephemeral: true
      });
    }
    const sent = await targetChannel.send({
      content: extractEmbedMentionsToContent({ title, description }),
      embeds: [embed],
      allowedMentions: { parse: ["everyone", "roles", "users"] }
    });
    return interaction.reply({
      content: `\u2705 Embed published to <#${targetChannel.id}>! (Message ID: \`${sent.id}\`)`,
      ephemeral: true
    });
  }
  if (commandName === "dashboard") {
    const dashboardUrl = guildId ? `${appUrl}/dashboard/${guildId}` : `${appUrl}/dashboard`;
    const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle("\u2699\uFE0F Server Dashboard").setDescription(`Configure Paradox for **${guild?.name}**:`).setTimestamp();
    const row = new import_discord3.ActionRowBuilder().addComponents(
      new import_discord3.ButtonBuilder().setLabel("Open Web Dashboard").setStyle(import_discord3.ButtonStyle.Link).setURL(dashboardUrl)
    );
    return interaction.reply({ embeds: [embed], components: [row] });
  }
  if (commandName === "serverinfo") {
    if (!guild) return interaction.reply({ content: "Must be used in a server.", ephemeral: true });
    const botMember = await guild.members.fetchMe().catch(() => null);
    const botRoleName = botMember?.roles.highest.name || "None";
    const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle(`\u{1F4CA} Server Info: ${guild.name}`).setThumbnail(guild.iconURL() || null).addFields(
      { name: "Server ID", value: guild.id, inline: true },
      { name: "Total Members", value: `${guild.memberCount}`, inline: true },
      { name: "Bot Role", value: botRoleName, inline: true }
    ).setFooter({ text: "Paradox Bot" }).setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }
  if (commandName === "postinvite") {
    if (!guild || !guildId) {
      return interaction.reply({ content: "\u274C This command can only be used inside a server.", ephemeral: true });
    }
    if (!isManager) {
      return interaction.reply({
        content: "\u26D4 You need the **Manage Server** or **Administrator** permission to post server invites.",
        ephemeral: true
      });
    }
    await interaction.deferReply({ ephemeral: true });
    const customMessage = interaction.options.getString("custom_message");
    const overrideUrl = interaction.options.getString("invite_url");
    const targetChannel = interaction.options.getChannel("channel") || interaction.channel;
    if (!targetChannel) {
      return interaction.editReply({ content: "\u274C Target channel not found or invalid." });
    }
    let inviteUrl = overrideUrl?.trim();
    if (!inviteUrl) {
      if (guild.vanityURLCode) {
        inviteUrl = `https://discord.gg/${guild.vanityURLCode}`;
      } else {
        try {
          const existingInvites = await guild.invites.fetch();
          const permanentInvite = existingInvites.find(
            (inv) => !inv.temporary && (inv.maxAge === 0 || inv.maxAge === null)
          );
          if (permanentInvite) {
            inviteUrl = permanentInvite.url;
          }
        } catch {
        }
        if (!inviteUrl) {
          try {
            const newInvite = await targetChannel.createInvite({
              maxAge: 0,
              maxUses: 0,
              unique: false,
              reason: `Aura /postinvite executed by ${interaction.user.tag}`
            });
            inviteUrl = newInvite.url;
          } catch (err) {
            return interaction.editReply({
              content: `\u274C Could not dynamically create an invite link: ${err.message}. Please provide an invite URL in the \`invite_url\` parameter or grant the bot **Create Instant Invite** permissions.`
            });
          }
        }
      }
    }
    const serverName = guild.name;
    const serverIcon = guild.iconURL({ size: 512 });
    const defaultTagline = "Enter the Aura. Find your people. Make memories.";
    const descriptionText = customMessage?.trim() || defaultTagline;
    const embed = new import_discord3.EmbedBuilder().setColor(9133302).setTitle(`\u2728 Welcome to ${serverName}`).setURL(inviteUrl).setDescription(
      `**${descriptionText}**

Click the title above or the button below to enter **${serverName}**!

\u{1F517} **Invite Link:** [${inviteUrl}](${inviteUrl})`
    ).setFooter({
      text: `${serverName} \u2022 Click title or button to join`,
      iconURL: serverIcon || void 0
    }).setTimestamp();
    if (serverIcon) {
      embed.setThumbnail(serverIcon);
    }
    const bannerUrl = guild.bannerURL({ size: 1024 }) || guild.splashURL({ size: 1024 });
    if (bannerUrl) {
      embed.setImage(bannerUrl);
    }
    const row = new import_discord3.ActionRowBuilder().addComponents(
      new import_discord3.ButtonBuilder().setLabel(`Join ${serverName}`).setStyle(import_discord3.ButtonStyle.Link).setURL(inviteUrl).setEmoji("\u{1F680}")
    );
    try {
      await targetChannel.send({
        content: `${inviteUrl}
*Enter the Aura. Find your people. Make memories.*`,
        embeds: [embed],
        components: [row]
      });
      return interaction.editReply({
        content: `\u2705 Branded server invite successfully posted to <#${targetChannel.id}>!
*(Note: Discord's native preview widget is rendered automatically by Discord clients and its appearance is controlled by Discord).*`
      });
    } catch (err) {
      return interaction.editReply({
        content: `\u274C Failed to post invite to <#${targetChannel.id}>: ${err.message}. Make sure the bot has **Send Messages** and **Embed Links** permissions in that channel.`
      });
    }
  }
  if (commandName === "gif") {
    const attachment = interaction.options.getAttachment("image");
    const url = interaction.options.getString("url");
    const style = interaction.options.getString("style") || "pulse";
    if (!attachment && !url) {
      return interaction.reply({
        content: "\u274C Please provide either an image attachment or a direct image URL.",
        ephemeral: true
      });
    }
    await interaction.deferReply();
    try {
      let imageBuffer;
      if (attachment) {
        if (!attachment.contentType?.startsWith("image/")) {
          return interaction.editReply({
            content: "\u274C The attached file must be an image (PNG, JPG, WEBP)."
          });
        }
        if (attachment.size > 8 * 1024 * 1024) {
          return interaction.editReply({
            content: "\u274C Image size exceeds the 8 MB maximum limit."
          });
        }
        imageBuffer = await fetchSafeImageBuffer(attachment.url, 8 * 1024 * 1024);
      } else {
        const check = validateImageUrl(url);
        if (!check.valid) {
          return interaction.editReply({
            content: `\u274C Invalid or unsafe image URL: ${check.reason}`
          });
        }
        imageBuffer = await fetchSafeImageBuffer(url, 8 * 1024 * 1024);
      }
      const gifBuffer = await makeImageIntoGif(imageBuffer, style);
      const fileAttachment = new import_discord3.AttachmentBuilder(gifBuffer, { name: "aura-animated.gif" });
      return interaction.editReply({
        content: `\u2728 **Animated GIF Ready!** (Style: \`${style}\`)`,
        files: [fileAttachment]
      });
    } catch (err) {
      return interaction.editReply({
        content: `\u274C Failed to generate animated GIF: ${err.message || "Unknown error occurred"}`
      });
    }
  }
  if (commandName === "quote" || commandName === "Quote Message" || commandName === "animatedquote") {
    const isAnimated = commandName === "animatedquote";
    const isContextMenu = interaction.isMessageContextMenuCommand?.() || commandName === "Quote Message";
    await interaction.deferReply();
    try {
      let targetMsg = null;
      let quoteText = null;
      let targetUser = null;
      let authorOverride = null;
      let bgAttachment = null;
      if (isContextMenu) {
        targetMsg = interaction.targetMessage;
      } else {
        const messageInput = interaction.options.getString("message");
        if (messageInput) {
          targetMsg = await resolveMessageFromInput(interaction.channel, messageInput);
          if (!targetMsg) {
            return interaction.editReply({
              content: `\u274C Could not find message \`${messageInput}\`. Please make sure the message exists in this server and channel.`
            });
          }
        }
        targetUser = interaction.options.getUser("user");
        quoteText = interaction.options.getString("quote");
        authorOverride = interaction.options.getString("author");
        bgAttachment = interaction.options.getAttachment("background");
      }
      let authorUser = interaction.user;
      const initialMember = interaction.member;
      let authorName = initialMember?.displayName || interaction.user.globalName || interaction.user.username;
      let authorTag = interaction.user.username;
      let avatarUrl = initialMember?.displayAvatarURL({ extension: "png", size: 512 }) || interaction.user.displayAvatarURL({ extension: "png", size: 512 });
      let timestamp = void 0;
      if (targetMsg) {
        quoteText = quoteText || targetMsg.content || (targetMsg.attachments.size > 0 ? "[Photo / Attachment]" : "[Quoted Message]");
        authorUser = targetMsg.author;
        const msgMember = targetMsg.member || await guild?.members.fetch(targetMsg.author.id).catch(() => null);
        authorName = msgMember?.displayName || targetMsg.author.globalName || targetMsg.author.username;
        authorTag = targetMsg.author.username;
        avatarUrl = msgMember?.displayAvatarURL({ extension: "png", size: 512 }) || targetMsg.author.displayAvatarURL({ extension: "png", size: 512 });
        timestamp = targetMsg.createdAt.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric"
        });
      } else if (targetUser) {
        authorUser = targetUser;
        const targetMember = await guild?.members.fetch(targetUser.id).catch(() => null);
        authorName = targetMember?.displayName || targetUser.globalName || targetUser.username;
        authorTag = targetUser.username;
        avatarUrl = targetMember?.displayAvatarURL({ extension: "png", size: 512 }) || targetUser.displayAvatarURL({ extension: "png", size: 512 });
      }
      if (authorOverride && authorOverride.trim()) {
        const rawOverride = authorOverride.trim();
        const mentionMatch = rawOverride.match(/<@!?(\d+)>/);
        const idToLookup = mentionMatch ? mentionMatch[1] : /^\d{17,20}$/.test(rawOverride) ? rawOverride : null;
        if (idToLookup) {
          const member = await guild?.members.fetch(idToLookup).catch(() => null);
          const user = member?.user || await client.users.fetch(idToLookup).catch(() => null);
          if (member) {
            authorUser = member.user;
            authorName = member.displayName;
            authorTag = member.user.username;
            if (!bgAttachment) avatarUrl = member.displayAvatarURL({ extension: "png", size: 512 });
          } else if (user) {
            authorUser = user;
            authorName = user.globalName || user.username;
            authorTag = user.username;
            if (!bgAttachment) avatarUrl = user.displayAvatarURL({ extension: "png", size: 512 });
          }
        } else {
          const cleanName = rawOverride.replace(/^@/, "").trim().toLowerCase();
          let memberMatch = guild ? (await guild.members.fetch({ query: cleanName, limit: 1 }).catch(() => null))?.first() : null;
          if (!memberMatch) {
            memberMatch = guild?.members.cache.find(
              (m) => m.displayName.toLowerCase() === cleanName || m.user.username.toLowerCase() === cleanName || m.user.globalName?.toLowerCase() === cleanName
            );
          }
          if (memberMatch) {
            authorUser = memberMatch.user;
            authorName = memberMatch.displayName;
            authorTag = memberMatch.user.username;
            if (!bgAttachment) avatarUrl = memberMatch.displayAvatarURL({ extension: "png", size: 512 });
          } else {
            authorName = rawOverride.replace(/^@/, "").trim();
          }
        }
      }
      authorName = await resolveMentionsToNames(authorName, guild);
      if (/<@!?\d+>/.test(authorName)) {
        authorName = authorTag || "Anonymous";
      }
      authorName = authorName.replace(/^@+/, "").trim();
      if (!quoteText || !quoteText.trim()) {
        return interaction.editReply({
          content: "\u274C Quote text is required. Please provide text in the `quote` option or specify a message to quote."
        });
      }
      const cleanQuote = await resolveMentionsToNames(quoteText.trim(), guild);
      const maxLength = isAnimated ? 600 : 1e3;
      if (cleanQuote.length > maxLength) {
        return interaction.editReply({
          content: `\u274C Quote text is too long! Please keep it under ${maxLength} characters.`
        });
      }
      let bgBuffer;
      if (bgAttachment) {
        if (!bgAttachment.contentType?.startsWith("image/")) {
          return interaction.editReply({
            content: "\u274C Background must be an image file (PNG, JPG, WEBP)."
          });
        }
        if (bgAttachment.size > 8 * 1024 * 1024) {
          return interaction.editReply({
            content: "\u274C Background image size exceeds the 8 MB maximum limit."
          });
        }
        bgBuffer = await fetchSafeImageBuffer(bgAttachment.url, 8 * 1024 * 1024);
      }
      const replyAuthor = (authorTag || authorName || "Anonymous").replace(/^@+/, "");
      if (isAnimated) {
        const gifBuffer = await generateAnimatedQuoteCard({
          text: cleanQuote,
          author: authorName,
          authorTag,
          avatarUrl,
          bgBuffer,
          serverName: guild?.name,
          timestamp
        });
        const fileAttachment = new import_discord3.AttachmentBuilder(gifBuffer, { name: "aura-animated-quote.gif" });
        return interaction.editReply({
          content: `\u2728 **Animated Quote by @${replyAuthor}**`,
          files: [fileAttachment]
        });
      } else {
        const cardBuffer = await generateQuoteCard({
          text: cleanQuote,
          author: authorName,
          authorTag,
          avatarUrl,
          bgBuffer,
          serverName: guild?.name,
          timestamp
        });
        const fileAttachment = new import_discord3.AttachmentBuilder(cardBuffer, { name: "aura-quote.png" });
        return interaction.editReply({
          content: `\u{1F4DC} **Quote by @${replyAuthor}**`,
          files: [fileAttachment]
        });
      }
    } catch (err) {
      return interaction.editReply({
        content: `\u274C Failed to generate quote card: ${err.message || "Unknown error occurred"}`
      });
    }
  }
  if (commandName === "announce") {
    if (!isManager) {
      return interaction.reply({
        content: "\u26D4 You need **Manage Server** permissions to broadcast announcements.",
        ephemeral: true
      });
    }
    const channel = interaction.options.getChannel("channel");
    const messageText = interaction.options.getString("message", true);
    const allowTyping = interaction.options.getBoolean("allow_typing") ?? false;
    const threadTitle = interaction.options.getString("thread_title") || "\u{1F4AC} Event Ideas / Discussion";
    const mention = interaction.options.getString("mention") || "NONE";
    const imageAttachment = interaction.options.getAttachment("image");
    const imageUrl = interaction.options.getString("image_url") || imageAttachment?.url || null;
    const pollQuestion = interaction.options.getString("poll_question")?.trim() || null;
    const pollOptionsRaw = interaction.options.getString("poll_options")?.trim() || null;
    const pollDuration = interaction.options.getInteger("poll_duration") ?? 24;
    const pollMultiselect = interaction.options.getBoolean("poll_multiselect") ?? false;
    await interaction.deferReply({ ephemeral: true });
    let pollPayload = void 0;
    if (pollQuestion || pollOptionsRaw) {
      const parsedAnswers = pollOptionsRaw ? pollOptionsRaw.split("|").map((opt) => opt.trim()).filter(Boolean).slice(0, 10).map((text) => ({ text: text.slice(0, 55) })) : [{ text: "Yes" }, { text: "No" }];
      if (parsedAnswers.length === 0) {
        return interaction.editReply({
          content: "\u274C Please provide at least 1 valid poll option separated by `|` (e.g., `Yes | No | Maybe`)."
        });
      }
      pollPayload = {
        question: { text: (pollQuestion || "Vote below!").slice(0, 300) },
        answers: parsedAnswers,
        duration: Math.min(Math.max(pollDuration, 1), 768),
        allowMultiselect: pollMultiselect
      };
    }
    let mentionPrefix = "";
    if (mention === "EVERYONE") mentionPrefix = "@everyone\n";
    if (mention === "HERE") mentionPrefix = "@here\n";
    const announcementId = import_crypto.default.randomUUID();
    let components = void 0;
    if (allowTyping) {
      components = [
        new import_discord3.ActionRowBuilder().addComponents(
          new import_discord3.ButtonBuilder().setCustomId(`announcement_idea_${announcementId}`).setLabel("\u{1F4A1} Type Your Idea / Feedback").setStyle(import_discord3.ButtonStyle.Primary).setEmoji("\u{1F4A1}")
        )
      ];
    }
    const files = [];
    if (imageAttachment) {
      files.push(new import_discord3.AttachmentBuilder(imageAttachment.url, { name: imageAttachment.name || "announcement.png" }));
    } else if (imageUrl) {
      files.push(new import_discord3.AttachmentBuilder(imageUrl, { name: "announcement.gif" }));
    }
    try {
      const sentMsg = await channel.send({
        content: mentionPrefix + messageText,
        files: files.length > 0 ? files : void 0,
        components,
        poll: pollPayload
      });
      let createdThreadId = null;
      let createdAdminChannelId = null;
      if (allowTyping) {
        try {
          const thread = await sentMsg.startThread({
            name: threadTitle.slice(0, 100),
            autoArchiveDuration: 1440
          });
          createdThreadId = thread.id;
          await thread.send({
            content: `\u{1F44B} **Welcome to the discussion thread for this announcement!**
Type your event ideas, thoughts, and suggestions below, or click the **\u{1F4A1} Type Your Idea** button above to submit feedback directly! \u{1F447}`
          });
        } catch (threadErr) {
          console.warn("[Bot:AnnounceThread] Notice: Could not start thread:", threadErr?.message);
        }
        try {
          const adminChan = await ensureAdminIdeasChannel(
            guild,
            { id: announcementId, channelId: channel.id, title: "Broadcast Announcement" },
            threadTitle
          );
          createdAdminChannelId = adminChan?.id || null;
        } catch (adminChanErr) {
          console.warn("[Bot:AnnounceAdminChan] Notice: Could not create admin channel:", adminChanErr?.message);
        }
      }
      await prisma.announcement.create({
        data: {
          id: announcementId,
          guildId: guild.id,
          channelId: channel.id,
          title: "Broadcast Announcement",
          content: messageText,
          embed: imageUrl ? JSON.stringify({ imageUrl }) : null,
          mentionType: mention,
          status: "PUBLISHED",
          publishedAt: /* @__PURE__ */ new Date(),
          messageId: sentMsg.id,
          allowTyping,
          threadName: allowTyping ? threadTitle : null,
          threadId: createdThreadId,
          adminChannelId: createdAdminChannelId
        }
      });
      return interaction.editReply({
        content: `\u2705 **Announcement Broadcasted!** Posted to <#${channel.id}>${pollPayload ? " with an interactive poll" : ""}${createdThreadId ? ` with discussion thread <#${createdThreadId}>` : ""}${createdAdminChannelId ? ` and private admin log <#${createdAdminChannelId}>` : ""}.`
      });
    } catch (err) {
      return interaction.editReply({
        content: `\u274C Failed to broadcast announcement: ${err.message}`
      });
    }
  }
  if (commandName === "setpfp") {
    if (!isManager) {
      return interaction.reply({
        content: "\u26D4 You need **Manage Server** permissions to change Paradox's server logo.",
        ephemeral: true
      });
    }
    const imageAttachment = interaction.options.getAttachment("image");
    const imageUrlInput = interaction.options.getString("image_url")?.trim() || null;
    const nicknameInput = interaction.options.getString("nickname");
    const resetLogo = interaction.options.getBoolean("reset") ?? false;
    const targetImageUrl = imageAttachment?.url || imageUrlInput;
    if (!resetLogo && !targetImageUrl && nicknameInput === null) {
      return interaction.reply({
        content: "\u26A0\uFE0F Please provide an `image`, an `image_url`, a `nickname`, or set `reset: True` to restore the default logo.",
        ephemeral: true
      });
    }
    await interaction.deferReply({ ephemeral: true });
    try {
      const updatedProfile = await updateBotGuildProfile(guild.id, {
        avatarDataUri: resetLogo ? null : void 0,
        imageUrl: resetLogo ? void 0 : targetImageUrl || void 0,
        nick: nicknameInput !== null ? nicknameInput : void 0
      });
      const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle("\u{1F5BC}\uFE0F Server Bot Profile Updated").setThumbnail(updatedProfile.displayAvatarUrl).setDescription(
        resetLogo ? `\u2705 Reset **Paradox**'s logo in **${guild.name}** back to the default global avatar.` : targetImageUrl ? `\u2705 Updated **Paradox**'s profile picture in **${guild.name}**!` : `\u2705 Updated **Paradox**'s nickname in **${guild.name}**!`
      ).addFields(
        {
          name: "Logo Status",
          value: updatedProfile.hasCustomAvatar ? "Custom Server Logo" : "Default Global Logo",
          inline: true
        },
        {
          name: "Server Nickname",
          value: updatedProfile.nick || updatedProfile.username,
          inline: true
        }
      );
      return interaction.editReply({ embeds: [embed] });
    } catch (err) {
      return interaction.editReply({
        content: `\u274C Failed to update server bot profile: ${err.message}`
      });
    }
  }
  if (commandName === "makerole") {
    const canManageRoles = memberPermissions?.has(import_discord3.PermissionsBitField.Flags.ManageRoles) || memberPermissions?.has(import_discord3.PermissionsBitField.Flags.Administrator);
    if (!canManageRoles) {
      return interaction.reply({
        content: "\u26D4 You need **Manage Roles** permissions to create roles.",
        ephemeral: true
      });
    }
    const roleName = interaction.options.getString("name", true).trim();
    const roleStyle = interaction.options.getString("style", true) || "SOLID";
    const color1Input = interaction.options.getString("color");
    const color2Input = interaction.options.getString("color2");
    const imageAttachment = interaction.options.getAttachment("image");
    const imageUrlInput = interaction.options.getString("image_url")?.trim() || null;
    const unicodeEmoji = interaction.options.getString("unicode_emoji")?.trim() || null;
    const hoist = interaction.options.getBoolean("hoist") ?? false;
    const mentionable = interaction.options.getBoolean("mentionable") ?? false;
    const primaryColor = parseRoleColorInt(color1Input) ?? 5793266;
    const secondaryColor = roleStyle === "GRADIENT" ? parseRoleColorInt(color2Input) ?? 15418782 : null;
    if (color1Input && parseRoleColorInt(color1Input) === null) {
      return interaction.reply({
        content: `\u274C Invalid primary color \`${color1Input}\`. Use a hex code like \`#FF5733\` or a color name like \`red\`, \`blue\`, \`gold\`, \`purple\`, \`pink\`, \`cyan\`, \`green\`.`,
        ephemeral: true
      });
    }
    if (roleStyle === "GRADIENT" && color2Input && parseRoleColorInt(color2Input) === null) {
      return interaction.reply({
        content: `\u274C Invalid second color \`${color2Input}\`. Use a hex code like \`#5865F2\` or a color name like \`purple\`, \`blue\`, \`gold\`.`,
        ephemeral: true
      });
    }
    await interaction.deferReply({ ephemeral: true });
    try {
      const { role, warnings } = await createGuildRoleWithStyle(guild.id, {
        name: roleName,
        style: roleStyle,
        primaryColor,
        secondaryColor,
        iconUrl: imageAttachment?.url || imageUrlInput,
        unicodeEmoji,
        hoist,
        mentionable
      });
      const hex1 = `#${primaryColor.toString(16).padStart(6, "0").toUpperCase()}`;
      const hex2 = secondaryColor !== null ? `#${secondaryColor.toString(16).padStart(6, "0").toUpperCase()}` : null;
      const embed = new import_discord3.EmbedBuilder().setColor(role.color || primaryColor).setTitle(`\u2705 Role Created: @${role.name}`).setDescription(`Successfully created <@&${role.id}> in **${guild.name}**!`).addFields(
        {
          name: "Style",
          value: roleStyle === "GRADIENT" ? "\u{1F308} Gradient (2 Colors)" : roleStyle === "HOLOGRAPHIC" ? "\u2728 Holographic" : "\u{1F3A8} Solid",
          inline: true
        },
        {
          name: "Colors",
          value: roleStyle === "HOLOGRAPHIC" ? "Iridescent Preset" : hex2 ? `${hex1} \u2192 ${hex2}` : hex1,
          inline: true
        },
        {
          name: "Settings",
          value: `Hoisted: ${hoist ? "Yes" : "No"} \u2022 Mentionable: ${mentionable ? "Yes" : "No"}`,
          inline: true
        }
      );
      if (warnings.length > 0) {
        embed.addFields({
          name: "\u26A0\uFE0F Discord Server Notes",
          value: warnings.map((w) => `\u2022 ${w}`).join("\n")
        });
      }
      return interaction.editReply({ embeds: [embed] });
    } catch (err) {
      return interaction.editReply({
        content: `\u274C Failed to create role: ${err.message}`
      });
    }
  }
  if (commandName === "massrole") {
    const canManageRoles = memberPermissions?.has(import_discord3.PermissionsBitField.Flags.ManageRoles) || memberPermissions?.has(import_discord3.PermissionsBitField.Flags.Administrator);
    if (!canManageRoles) {
      return interaction.reply({
        content: "\u26D4 You need **Manage Roles** permissions to create roles.",
        ephemeral: true
      });
    }
    const rolesText = interaction.options.getString("roles")?.trim() || "";
    const fileAttachment = interaction.options.getAttachment("file");
    const styleChoice = interaction.options.getString("style") || "AUTO";
    const hoist = interaction.options.getBoolean("hoist") ?? false;
    const mentionable = interaction.options.getBoolean("mentionable") ?? false;
    if (!rolesText && !fileAttachment) {
      const modal = new import_discord3.ModalBuilder().setCustomId(`massrole_modal_${styleChoice}_${hoist ? "1" : "0"}_${mentionable ? "1" : "0"}`).setTitle("\u{1F3A8} Mass Create Roles").addComponents(
        new import_discord3.ActionRowBuilder().addComponents(
          new import_discord3.TextInputBuilder().setCustomId("roles_list").setLabel("Roles (Name, #Color1, #Color2 per line)").setStyle(import_discord3.TextInputStyle.Paragraph).setPlaceholder(
            "Cotton Candy, #FF9A9E, #FECFEF\nLavender Mist, #C3B1E1, #E0C3FC\nMint Sorbet, #A8E6CF, #DCEDC1"
          ).setRequired(true).setMaxLength(4e3)
        )
      );
      return await interaction.showModal(modal);
    }
    await interaction.deferReply({ ephemeral: true });
    let rawInput = rolesText;
    if (fileAttachment) {
      try {
        const res = await fetch(fileAttachment.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const fileText = await res.text();
        rawInput = rawInput ? `${rawInput}
${fileText}` : fileText;
      } catch (err) {
        return interaction.editReply({
          content: `\u274C Failed to read attached file: ${err.message}`
        });
      }
    }
    const entries = parseMassRoleInput(rawInput, styleChoice);
    if (entries.length === 0) {
      return interaction.editReply({
        content: "\u274C No valid roles found. Use format: `Role Name, #Color1, #Color2` (one per line)."
      });
    }
    const result = await executeMassRoleCreation(guild.id, entries, { hoist, mentionable });
    const embed = buildMassRoleSummaryEmbed(guild.name, result, entries.length);
    return interaction.editReply({ embeds: [embed] });
  }
  if (commandName === "watch") {
    await interaction.deferReply();
    const chosenActivityKey = interaction.options.getString("activity") || "WATCH_TOGETHER";
    const targetChannel = interaction.options.getChannel("channel");
    const optimizeQuality = interaction.options.getBoolean("optimize_quality") ?? true;
    const member = interaction.member;
    const voiceChannel = targetChannel || member?.voice?.channel;
    if (!voiceChannel || voiceChannel.type !== import_discord3.ChannelType.GuildVoice && voiceChannel.type !== import_discord3.ChannelType.GuildStageVoice) {
      return interaction.editReply({
        content: "\u26A0\uFE0F **No Voice Channel Found!**\nPlease join a voice channel first, or select a voice channel in the `channel:` option of this command."
      });
    }
    const activity = DISCORD_ACTIVITIES[chosenActivityKey] || DISCORD_ACTIVITIES.WATCH_TOGETHER;
    try {
      const inviteData = await createDiscordActivityInvite(voiceChannel.id, activity.id);
      let qualityInfo = null;
      if (optimizeQuality) {
        qualityInfo = await optimizeVoiceChannelForCinema(voiceChannel.id, { guildId: guild?.id }).catch((err) => {
          console.warn("[Bot:Watch] Could not auto-optimize voice channel:", err.message);
          return null;
        });
      }
      const bitrateKbps = qualityInfo?.newBitrate ? Math.round(qualityInfo.newBitrate / 1e3) : 96;
      const embed = new import_discord3.EmbedBuilder().setColor(15401984).setTitle(`\u{1F3AC} Cinema Lounge & Watch Party: ${activity.name}`).setDescription(
        `Stream movies, anime, and videos with friends in <#${voiceChannel.id}> with **zero video quality loss**, **no frame stuttering**, and **uncapped audio**!

\u{1F4FA} **Activity:** ${activity.emoji} **${activity.name}**
\u{1F50A} **Channel Audio Bitrate:** **${bitrateKbps} kbps** (Uncapped HD)
\u{1F3A5} **Video Quality Mode:** **FULL High-Definition (Resolution Lock enabled)**

\u{1F449} **Click the button below to launch the player directly in your Voice Channel!**`
      ).addFields(
        {
          name: "\u{1F31F} Why Watch Without Screen-Sharing?",
          value: "\u2022 **Native Source Resolution:** Videos stream directly from the video host in 1080p/4K to each person rather than being downscaled by Discord WebRTC screen-sharing.\n\u2022 **Zero Black Screen:** Completely bypasses DRM hardware-acceleration black screens from streaming sites.\n\u2022 **Synced Controls:** Anyone in the VC can pause, play, or scrub forward together in exact sync!"
        },
        {
          name: "\u{1F6E1}\uFE0F Streaming from Browser / Screen Share?",
          value: "If you screen share a browser window (Netflix, Prime, Anime), turn off **Hardware Acceleration** (`Settings > System > Use graphics acceleration when available -> OFF`) to prevent Discord's black screen!"
        }
      ).setFooter({ text: "Paradox Cinema \u2022 Uncapped Quality Watch Party" }).setTimestamp();
      const row = new import_discord3.ActionRowBuilder().addComponents(
        new import_discord3.ButtonBuilder().setLabel(`\u{1F680} Launch ${activity.name}`).setStyle(import_discord3.ButtonStyle.Link).setURL(inviteData.inviteUrl),
        new import_discord3.ButtonBuilder().setLabel("\u{1F37F} Join Voice Channel").setStyle(import_discord3.ButtonStyle.Link).setURL(`https://discord.com/channels/${guildId}/${voiceChannel.id}`),
        new import_discord3.ButtonBuilder().setLabel("\u{1F3A5} Open Web Theater").setStyle(import_discord3.ButtonStyle.Link).setURL(`${appUrl}/dashboard/${guildId}/theater`)
      );
      return interaction.editReply({
        embeds: [embed],
        components: [row]
      });
    } catch (err) {
      return interaction.editReply({
        content: `\u274C **Failed to launch Watch Party:** ${err.message}`
      });
    }
  }
  if (commandName === "cinema") {
    await interaction.deferReply();
    const targetChannel = interaction.options.getChannel("channel");
    const chosenBitrate = interaction.options.getInteger("bitrate");
    const member = interaction.member;
    const voiceChannel = targetChannel || member?.voice?.channel;
    if (!voiceChannel || voiceChannel.type !== import_discord3.ChannelType.GuildVoice && voiceChannel.type !== import_discord3.ChannelType.GuildStageVoice) {
      return interaction.editReply({
        content: "\u26A0\uFE0F **No Voice Channel Found!**\nPlease join a voice channel first, or select a voice channel in the `channel:` option of this command."
      });
    }
    try {
      const result = await optimizeVoiceChannelForCinema(voiceChannel.id, {
        guildId: guild?.id,
        preferredBitrate: chosenBitrate || void 0,
        videoQualityMode: 2
        // FULL
      });
      const oldKbps = result.oldBitrate ? Math.round(result.oldBitrate / 1e3) : 64;
      const newKbps = Math.round(result.newBitrate / 1e3);
      const embed = new import_discord3.EmbedBuilder().setColor(5763719).setTitle("\u{1F37F} Voice Channel Cinema Mode Activated").setDescription(
        `Successfully optimized **<#${voiceChannel.id}>** for high-fidelity movie and video streaming!

\u{1F50A} **Audio Bitrate:** **${newKbps} kbps** (Upgraded from ${oldKbps} kbps)
\u{1F3AC} **Video Quality Mode:** **FULL High-Definition (Resolution Lock enabled)**`
      ).addFields(
        {
          name: "\u{1F6E1}\uFE0F Step 1: Prevent Discord Black Screen (DRM Fix)",
          value: "When streaming Netflix, Disney+, Prime Video, or anime sites in Discord:\n1. Open Chrome, Brave, or Edge **Settings** \u2699\uFE0F\n2. Search for **Hardware Acceleration** (under System)\n3. Turn **OFF** *'Use graphics acceleration when available'*\n4. Relaunch browser \u2014 black screen is permanently gone!"
        },
        {
          name: "\u{1F3A7} Step 2: Unmuffled Movie Audio",
          value: "In Discord **User Settings > Voice & Video**:\n\u2022 Set **Noise Suppression** to **None** or **Standard** (disable *Krisp*, which mistakenly cuts out movie soundtracks and whisper dialogue!)\n\u2022 Enable **High Packet Priority (Quality of Service)** for lag-free audio."
        },
        {
          name: "\u{1F4FA} Step 3: Stream Settings",
          value: "\u2022 Share the **Application Window** (not Entire Screen) for crisp text & 0 frame tearing.\n\u2022 Choose **Source** resolution and **60 FPS** (or 30 FPS for cinematic films to eliminate micro-stuttering)."
        }
      ).setFooter({ text: "Paradox Cinema Optimizer \u2022 Maximum Bitrate & Full Video Quality" }).setTimestamp();
      const row = new import_discord3.ActionRowBuilder().addComponents(
        new import_discord3.ButtonBuilder().setLabel("\u{1F37F} Join Voice Channel").setStyle(import_discord3.ButtonStyle.Link).setURL(`https://discord.com/channels/${guildId}/${voiceChannel.id}`),
        new import_discord3.ButtonBuilder().setLabel("\u{1F3A5} Open Web Theater").setStyle(import_discord3.ButtonStyle.Link).setURL(`${appUrl}/dashboard/${guildId}/theater`)
      );
      return interaction.editReply({
        embeds: [embed],
        components: [row]
      });
    } catch (err) {
      return interaction.editReply({
        content: `\u274C **Failed to optimize voice channel:** ${err.message}`
      });
    }
  }
}
async function handleTextCommand(message, prefix) {
  const content = message.content.slice(prefix.length).trim();
  const args = content.split(/\s+/);
  const command = args[0]?.toLowerCase();
  const guild = message.guild;
  const member = message.member;
  const isManager = member?.permissions.has(import_discord3.PermissionsBitField.Flags.ManageGuild) || member?.permissions.has(import_discord3.PermissionsBitField.Flags.Administrator);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  if (command === "ping") {
    const ping = message.client.ws.ping;
    return message.reply(`\u{1F3D3} Pong! WebSocket Latency: **${ping}ms**`);
  }
  if (command === "quote" || command === "q") {
    try {
      let targetMsg = null;
      let quoteText = null;
      if (message.reference?.messageId) {
        try {
          targetMsg = await message.fetchReference().catch(() => null);
          if (!targetMsg && message.channel && "messages" in message.channel) {
            targetMsg = await message.channel.messages.fetch(message.reference.messageId).catch(() => null);
          }
        } catch {
        }
        if (args.length > 1) {
          quoteText = args.slice(1).join(" ");
        }
      } else if (args[1]) {
        targetMsg = await resolveMessageFromInput(message.channel, args[1]);
        if (!targetMsg) {
          quoteText = args.slice(1).join(" ");
        }
      }
      let authorUser = message.author;
      let authorName = message.member?.displayName || message.author.globalName || message.author.username;
      let authorTag = message.author.username;
      let avatarUrl = message.member?.displayAvatarURL({ extension: "png", size: 512, forceStatic: true }) || message.author.displayAvatarURL({ extension: "png", size: 512, forceStatic: true });
      if (targetMsg) {
        quoteText = quoteText || targetMsg.content || (targetMsg.attachments.size > 0 ? "[Photo / Attachment]" : "[Quoted Message]");
        authorUser = targetMsg.author;
        const targetMember = targetMsg.member || await guild?.members.fetch(targetMsg.author.id).catch(() => null);
        authorName = targetMember?.displayName || targetMsg.author.globalName || targetMsg.author.username;
        authorTag = targetMsg.author.username;
        avatarUrl = targetMember?.displayAvatarURL({ extension: "png", size: 512, forceStatic: true }) || targetMsg.author.displayAvatarURL({ extension: "png", size: 512, forceStatic: true });
      } else if (message.mentions.users.size > 0) {
        const mentionedMember = message.mentions.members?.first();
        const mentionedUser = message.mentions.users.first();
        authorUser = mentionedUser;
        authorName = mentionedMember?.displayName || mentionedUser.globalName || mentionedUser.username;
        authorTag = mentionedUser.username;
        avatarUrl = mentionedMember?.displayAvatarURL({ extension: "png", size: 512, forceStatic: true }) || mentionedUser.displayAvatarURL({ extension: "png", size: 512, forceStatic: true });
        quoteText = args.slice(1).join(" ").replace(/<@!?\d+>/g, "").trim();
      } else {
        const rawText = args.slice(1).join(" ").trim();
        const dashMatch = rawText.match(/^["“”]?(.*?)["“”]?\s*[-—–]\s*@?([A-Za-z0-9_.\s]+)$/);
        if (dashMatch) {
          quoteText = dashMatch[1].trim();
          const possibleName = dashMatch[2].trim().toLowerCase();
          let memberMatch = guild ? (await guild.members.fetch({ query: possibleName, limit: 1 }).catch(() => null))?.first() : null;
          if (!memberMatch) {
            memberMatch = guild?.members.cache.find(
              (m) => m.displayName.toLowerCase() === possibleName || m.user.username.toLowerCase() === possibleName || m.user.globalName?.toLowerCase() === possibleName
            );
          }
          if (memberMatch) {
            authorUser = memberMatch.user;
            authorName = memberMatch.displayName;
            authorTag = memberMatch.user.username;
            avatarUrl = memberMatch.displayAvatarURL({ extension: "png", size: 512, forceStatic: true });
          } else {
            authorName = dashMatch[2].trim();
          }
        }
      }
      if (!quoteText || !quoteText.trim()) {
        return message.reply(`\u{1F4A1} **Usage:** Reply to any message and type \`${prefix}quote\` to turn it into a photo quote!`);
      }
      authorName = await resolveMentionsToNames(authorName, guild);
      if (/<@!?\d+>/.test(authorName)) {
        authorName = authorTag || "Anonymous";
      }
      authorName = authorName.replace(/^@+/, "").trim();
      const cleanQuote = await resolveMentionsToNames(quoteText.trim(), guild);
      await message.channel.sendTyping().catch(() => null);
      const cardBuffer = await generateQuoteCard({
        text: cleanQuote,
        author: authorName,
        authorTag,
        avatarUrl,
        serverName: guild?.name
      });
      const replyAuthor = (authorTag || authorName || "Anonymous").replace(/^@+/, "");
      const fileAttachment = new import_discord3.AttachmentBuilder(cardBuffer, { name: "quote.png" });
      return message.reply({
        content: `\u{1F4DC} **Quote by @${replyAuthor}**`,
        files: [fileAttachment]
      });
    } catch (err) {
      console.error("[Bot:Quote] Error generating quote card:", err);
      return message.reply(`\u274C Failed to generate quote card: ${err.message || "Unknown error occurred"}`);
    }
  }
  if (command === "help") {
    const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle("\u{1F916} Paradox Specialist Bot \u2014 Command Guide").setDescription(
      `Current Server Prefix: \`${prefix}\`

Paradox is optimized for **Visual Roles** and **Social Video Fixes**.`
    ).addFields(
      {
        name: "\u{1F3AD} Roles & Reaction Commands",
        value: `\`${prefix}rr unique <msgId> <emoji> <@role>\` \u2014 Single-choice role (auto-swaps)
\`${prefix}rr onetime <msgId> <emoji> <@role>\` \u2014 One-time claim (verification lock)
\`${prefix}rr multi <msgId> <emoji> <@role>\` \u2014 Multi-role (toggle freely)
\`${prefix}rr restrict <msgId> <emoji> <@role> <@reqRole>\` \u2014 Restricted role
\`${prefix}rr setmode <msgId> <unique|onetime|multi>\` \u2014 Switch message mode
\`${prefix}rr remove <msgId> <emoji>\` \u2014 Remove mapping
\`${prefix}rr deletedeck <msgId> [--discord]\` \u2014 Delete entire deck & roles
\`${prefix}rr purge [--discord]\` \u2014 Purge all role mappings in server
\`${prefix}rr list\` \u2014 List active mappings`
      },
      {
        name: "\u{1F3A5} Video Fixer Commands",
        value: `\`${prefix}videofix status\` \u2014 Fixer status & platforms
\`${prefix}videofix toggle\` \u2014 Toggle on/off
\`${prefix}videofix deletebtn <on|off>\` \u2014 Toggle author \u{1F5D1}\uFE0F button`
      },
      {
        name: "\u{1F4E2} Embeds & Utilities",
        value: `\`${prefix}embed <title> | <description>\` \u2014 Post quick embed
\`${prefix}embed edit <msgId> <title> | <description>\` \u2014 Edit existing embed
\`${prefix}prefix <newPrefix>\` \u2014 Change server prefix
\`${prefix}dashboard\` \u2014 Web dashboard link`
      },
      {
        name: "\u{1F3AC} VC Cinema & Watch Party (Zero Quality Loss)",
        value: `\`${prefix}watch [activity]\` \u2014 Instant 1-click watch party launcher in your VC
\`${prefix}cinema\` \u2014 Instant VC bitrate and video quality boost with black-screen fix guide`
      }
    ).setFooter({ text: "Type '/' to use interactive Discord slash commands!" }).setTimestamp();
    return message.reply({ embeds: [embed] });
  }
  if (command === "prefix") {
    if (!guild || !member) return;
    if (!isManager) return message.reply("\u26D4 You need the **Manage Server** permission to change prefix.");
    const newPrefix = args[1]?.trim();
    if (!newPrefix || newPrefix.length > 5) {
      return message.reply(`Usage: \`${prefix}prefix <newPrefix>\` (1-5 characters)`);
    }
    await prisma.guildConfig.update({
      where: { id: guild.id },
      data: { prefix: newPrefix }
    });
    return message.reply(`\u2705 Command prefix updated! The new prefix is now \`${newPrefix}\` (e.g. \`${newPrefix}help\`).`);
  }
  if (command === "rr" || command === "reactionrole") {
    if (!guild || !member) return;
    if (!isManager) return message.reply("\u26D4 You need the **Manage Server** permission.");
    const sub = args[1]?.toLowerCase();
    if (sub === "add") {
      const msgId = args[2];
      const emoji = args[3];
      const roleMention = message.mentions.roles.first() || guild.roles.cache.get(args[4]);
      const mode = args[5]?.toUpperCase() || "TOGGLE";
      if (!msgId || !emoji || !roleMention) {
        return message.reply(
          `Usage: \`${prefix}rr add <message_id> <emoji> <@role> [TOGGLE|UNIQUE|VERIFY]\``
        );
      }
      const botMember = await guild.members.fetchMe().catch(() => null);
      if (!botMember || !botMember.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles)) {
        return message.reply("\u274C The bot is missing **Manage Roles** permission.");
      }
      if (roleMention.position >= botMember.roles.highest.position) {
        return message.reply(`\u274C **${roleMention.name}** is positioned higher than the bot's role.`);
      }
      const targetMsg = await message.channel.messages.fetch(msgId).catch(() => null);
      if (targetMsg) await targetMsg.react(emoji).catch(() => null);
      await prisma.reactionRole.create({
        data: {
          guildId: guild.id,
          channelId: message.channel.id,
          messageId: msgId,
          emoji,
          roleId: roleMention.id,
          roleName: roleMention.name,
          type: "REACTION",
          mode
        }
      });
      return message.reply(
        `\u2705 Reaction role configured with mode \`${mode}\`! Reacting with ${emoji} grants **${roleMention.name}**.`
      );
    }
    if (sub === "unique") {
      const msgId = args[2];
      const emoji = args[3];
      const roleMention = message.mentions.roles.first() || guild.roles.cache.get(args[4]);
      if (!msgId || !emoji || !roleMention) {
        return message.reply(`Usage: \`${prefix}rr unique <message_id> <emoji> <@role>\`
*Selecting this role will revoke any previously equipped role in this panel.*`);
      }
      const botMember = await guild.members.fetchMe().catch(() => null);
      if (!botMember || !botMember.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles)) {
        return message.reply("\u274C The bot is missing **Manage Roles** permission.");
      }
      if (roleMention.position >= botMember.roles.highest.position) {
        return message.reply(`\u274C **${roleMention.name}** is positioned higher than the bot's role.`);
      }
      const targetMsg = await message.channel.messages.fetch(msgId).catch(() => null);
      if (targetMsg) await targetMsg.react(emoji).catch(() => null);
      await prisma.reactionRole.create({
        data: {
          guildId: guild.id,
          channelId: message.channel.id,
          messageId: msgId,
          emoji,
          roleId: roleMention.id,
          roleName: roleMention.name,
          type: "REACTION",
          mode: "UNIQUE"
        }
      });
      return message.reply(`\u{1F518} **Unique Role Configured:** Reacting with ${emoji} gives **${roleMention.name}** and revokes other roles in this group!`);
    }
    if (sub === "onetime" || sub === "verify") {
      const msgId = args[2];
      const emoji = args[3];
      const roleMention = message.mentions.roles.first() || guild.roles.cache.get(args[4]);
      if (!msgId || !emoji || !roleMention) {
        return message.reply(`Usage: \`${prefix}rr onetime <message_id> <emoji> <@role>\`
*Members can claim this role only once; cannot be removed.*`);
      }
      const botMember = await guild.members.fetchMe().catch(() => null);
      if (!botMember || !botMember.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles)) {
        return message.reply("\u274C The bot is missing **Manage Roles** permission.");
      }
      if (roleMention.position >= botMember.roles.highest.position) {
        return message.reply(`\u274C **${roleMention.name}** is positioned higher than the bot's role.`);
      }
      const targetMsg = await message.channel.messages.fetch(msgId).catch(() => null);
      if (targetMsg) await targetMsg.react(emoji).catch(() => null);
      await prisma.reactionRole.create({
        data: {
          guildId: guild.id,
          channelId: message.channel.id,
          messageId: msgId,
          emoji,
          roleId: roleMention.id,
          roleName: roleMention.name,
          type: "REACTION",
          mode: "VERIFY"
        }
      });
      return message.reply(`\u{1F512} **One-Time Role Configured:** Reacting with ${emoji} grants **${roleMention.name}** permanently (verification lock)!`);
    }
    if (sub === "multi" || sub === "multirole") {
      const msgId = args[2];
      const emoji = args[3];
      const roleMention = message.mentions.roles.first() || guild.roles.cache.get(args[4]);
      if (!msgId || !emoji || !roleMention) {
        return message.reply(`Usage: \`${prefix}rr multi <message_id> <emoji> <@role>\`
*Members can toggle multiple roles freely.*`);
      }
      const botMember = await guild.members.fetchMe().catch(() => null);
      if (!botMember || !botMember.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles)) {
        return message.reply("\u274C The bot is missing **Manage Roles** permission.");
      }
      if (roleMention.position >= botMember.roles.highest.position) {
        return message.reply(`\u274C **${roleMention.name}** is positioned higher than the bot's role.`);
      }
      const targetMsg = await message.channel.messages.fetch(msgId).catch(() => null);
      if (targetMsg) await targetMsg.react(emoji).catch(() => null);
      await prisma.reactionRole.create({
        data: {
          guildId: guild.id,
          channelId: message.channel.id,
          messageId: msgId,
          emoji,
          roleId: roleMention.id,
          roleName: roleMention.name,
          type: "REACTION",
          mode: "TOGGLE"
        }
      });
      return message.reply(`\u{1F501} **Multi-Role Configured:** Reacting with ${emoji} toggles **${roleMention.name}**.`);
    }
    if (sub === "restrict") {
      const msgId = args[2];
      const emoji = args[3];
      const rolesMentioned = message.mentions.roles;
      const targetRole = rolesMentioned.first() || guild.roles.cache.get(args[4]);
      const requiredRole = rolesMentioned.size > 1 ? rolesMentioned.at(1) : guild.roles.cache.get(args[5]);
      if (!msgId || !emoji || !targetRole || !requiredRole) {
        return message.reply(`Usage: \`${prefix}rr restrict <message_id> <emoji> <@targetRole> <@requiredRole>\`
*Requires members to have @requiredRole before they can claim @targetRole.*`);
      }
      const botMember = await guild.members.fetchMe().catch(() => null);
      if (!botMember || !botMember.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles)) {
        return message.reply("\u274C The bot is missing **Manage Roles** permission.");
      }
      if (targetRole.position >= botMember.roles.highest.position) {
        return message.reply(`\u274C **${targetRole.name}** is positioned higher than the bot's role.`);
      }
      const targetMsg = await message.channel.messages.fetch(msgId).catch(() => null);
      if (targetMsg) await targetMsg.react(emoji).catch(() => null);
      await prisma.reactionRole.create({
        data: {
          guildId: guild.id,
          channelId: message.channel.id,
          messageId: msgId,
          emoji,
          roleId: targetRole.id,
          roleName: targetRole.name,
          type: "REACTION",
          mode: "TOGGLE",
          requiredRoleId: requiredRole.id
        }
      });
      return message.reply(`\u{1F6E1}\uFE0F **Restricted Role Configured:** Reacting with ${emoji} grants **${targetRole.name}**, but ONLY if the member already has **${requiredRole.name}**!`);
    }
    if (sub === "setmode" || sub === "mode") {
      const msgId = args[2];
      const rawMode = args[3]?.toLowerCase();
      let modeToSet = "TOGGLE";
      if (rawMode === "unique" || rawMode === "radio") modeToSet = "UNIQUE";
      else if (rawMode === "onetime" || rawMode === "verify") modeToSet = "VERIFY";
      else if (rawMode === "multi" || rawMode === "toggle") modeToSet = "TOGGLE";
      else if (rawMode === "reversed" || rawMode === "remove") modeToSet = "REVERSED";
      else {
        return message.reply(`Usage: \`${prefix}rr setmode <message_id> <unique|onetime|multi|reversed>\``);
      }
      const updated = await prisma.reactionRole.updateMany({
        where: { guildId: guild.id, messageId: msgId },
        data: { mode: modeToSet }
      });
      if (updated.count === 0) {
        return message.reply(`\u26A0\uFE0F No reaction role mappings found for message \`${msgId}\`.`);
      }
      return message.reply(`\u2705 Updated **${updated.count}** role mapping(s) on message \`${msgId}\` to mode **\`${modeToSet}\`**!`);
    }
    if (sub === "remove") {
      const msgId = args[2];
      const emoji = args[3];
      if (!msgId || !emoji) return message.reply(`Usage: \`${prefix}rr remove <message_id> <emoji>\``);
      await prisma.reactionRole.deleteMany({
        where: { guildId: guild.id, messageId: msgId, emoji }
      });
      return message.reply(`\u2705 Removed mapping for ${emoji} on message \`${msgId}\`.`);
    }
    if (sub === "deletedeck" || sub === "deldeck") {
      const msgId = args[2]?.trim();
      const deleteMsg = args[3]?.toLowerCase() === "--discord" || args[3]?.toLowerCase() === "true";
      if (!msgId) {
        return message.reply(`Usage: \`${prefix}rr deletedeck <message_id> [--discord]\`
*(Add \`--discord\` to also delete the message from the channel)*`);
      }
      const mappings = await prisma.reactionRole.findMany({
        where: { guildId: guild.id, messageId: msgId }
      });
      if (mappings.length === 0) {
        return message.reply(`\u26A0\uFE0F No role deck found matching Message ID \`${msgId}\`.`);
      }
      const count = mappings.length;
      const channelId = mappings[0].channelId;
      if (deleteMsg && channelId) {
        try {
          const ch = await guild.channels.fetch(channelId).catch(() => null);
          if (ch && "messages" in ch) {
            const msg = await ch.messages.fetch(msgId).catch(() => null);
            if (msg) await msg.delete().catch(() => null);
          }
        } catch {
        }
      }
      await prisma.reactionRole.deleteMany({
        where: { guildId: guild.id, messageId: msgId }
      });
      return message.reply(`\u{1F5D1}\uFE0F **Role Deck Deleted:** Removed all **${count}** role mapping(s) from message \`${msgId}\`${deleteMsg ? " and deleted the Discord message" : ""}!`);
    }
    if (sub === "purge" || sub === "deleteall") {
      const deleteMsgs = args[2]?.toLowerCase() === "--discord" || args[2]?.toLowerCase() === "true";
      if (deleteMsgs) {
        const distinctMessages = await prisma.reactionRole.findMany({
          where: { guildId: guild.id },
          select: { channelId: true, messageId: true },
          distinct: ["channelId", "messageId"]
        });
        for (const m of distinctMessages) {
          if (m.channelId && m.messageId) {
            try {
              const ch = await guild.channels.fetch(m.channelId).catch(() => null);
              if (ch && "messages" in ch) {
                const msg = await ch.messages.fetch(m.messageId).catch(() => null);
                if (msg) await msg.delete().catch(() => null);
              }
            } catch {
            }
          }
        }
      }
      const deleted = await prisma.reactionRole.deleteMany({
        where: { guildId: guild.id }
      });
      return message.reply(`\u{1F9F9} **Purge Complete:** Successfully deleted all **${deleted.count}** reaction role mappings and decks in this server${deleteMsgs ? " and deleted their Discord messages" : ""}!`);
    }
    if (sub === "clean") {
      const all = await prisma.reactionRole.findMany({ where: { guildId: guild.id } });
      let purged = 0;
      for (const m of all) {
        if (!guild.roles.cache.has(m.roleId)) {
          await prisma.reactionRole.delete({ where: { id: m.id } });
          purged++;
        }
      }
      return message.reply(`\u{1F9F9} Cleaned up **${purged}** deleted role mapping(s).`);
    }
    if (sub === "list") {
      const all = await prisma.reactionRole.findMany({ where: { guildId: guild.id } });
      if (all.length === 0) return message.reply("No reaction roles configured yet.");
      const summary = all.map((m) => `\u2022 ${m.emoji} **${m.roleName}** (\`${m.mode || "TOGGLE"}\`)`).join("\n");
      return message.reply(`**Active Roles:**
${summary}`);
    }
  }
  if (command === "videofix") {
    if (!guild || !member) return;
    const sub = args[1]?.toLowerCase();
    if (sub === "toggle") {
      if (!isManager) return message.reply("\u26D4 You need **Manage Server** permission.");
      const config2 = await prisma.guildConfig.findUnique({ where: { id: guild.id } });
      const current = config2?.videoFixerEnabled ?? true;
      const updated = await prisma.guildConfig.update({
        where: { id: guild.id },
        data: { videoFixerEnabled: !current }
      });
      return message.reply(`\u{1F3A5} Video Fixer is now **${updated.videoFixerEnabled ? "Active" : "Disabled"}**.`);
    }
    if (sub === "deletebtn") {
      if (!isManager) return message.reply("\u26D4 You need **Manage Server** permission.");
      const val = args[2]?.toLowerCase() === "on";
      await prisma.guildConfig.update({
        where: { id: guild.id },
        data: { videoFixerDeleteButton: val }
      });
      return message.reply(`\u{1F5D1}\uFE0F Author dismiss button is now **${val ? "Enabled" : "Disabled"}**.`);
    }
    const config = await prisma.guildConfig.findUnique({ where: { id: guild.id } });
    const enabled = config?.videoFixerEnabled ?? true;
    return message.reply(
      `\u{1F3A5} **Social Video Fixer Engine:** ${enabled ? "Active \u2705" : "Disabled \u274C"}
Supported: Twitter/X, TikTok, Instagram Reels, Reddit, Bluesky, Threads`
    );
  }
  if (command === "embed") {
    if (!guild || !member) return;
    if (!isManager) return message.reply("\u26D4 You need **Manage Server** permission.");
    const raw = content.slice(command.length).trim();
    if (raw.toLowerCase().startsWith("edit")) {
      const editRaw = raw.slice(4).trim();
      const firstSpaceIdx = editRaw.indexOf(" ");
      if (firstSpaceIdx === -1) {
        return message.reply(`Usage: \`${prefix}embed edit <message_id> <title> | <description>\``);
      }
      const msgId = editRaw.slice(0, firstSpaceIdx).trim();
      const contentRest = editRaw.slice(firstSpaceIdx).trim();
      const parts2 = contentRest.split("|");
      const title2 = parts2[0]?.trim();
      const desc2 = parts2[1]?.trim();
      if (!msgId || !title2 || !desc2) {
        return message.reply(`Usage: \`${prefix}embed edit <message_id> <title> | <description>\``);
      }
      let targetMsg = await message.channel.messages.fetch(msgId).catch(() => null);
      if (!targetMsg) {
        for (const ch of guild.channels.cache.values()) {
          if (ch.isTextBased() && "messages" in ch) {
            targetMsg = await ch.messages.fetch(msgId).catch(() => null);
            if (targetMsg) break;
          }
        }
      }
      if (!targetMsg) {
        return message.reply(`\u274C Message \`${msgId}\` was not found. Make sure the message exists in a channel Paradox can read.`);
      }
      if (targetMsg.author.id !== message.client.user?.id) {
        return message.reply(`\u274C Paradox can only edit embed messages originally sent by Paradox itself.`);
      }
      const embed2 = new import_discord3.EmbedBuilder().setColor(5793266).setTitle(title2).setDescription(desc2).setTimestamp();
      await targetMsg.edit({ embeds: [embed2] });
      return message.reply(`\u2705 Successfully updated embed for message \`${msgId}\`!`);
    }
    const parts = raw.split("|");
    const title = parts[0]?.trim();
    const desc = parts[1]?.trim();
    if (!title || !desc) {
      return message.reply(`Usage: \`${prefix}embed <title> | <description>\`
Or to edit: \`${prefix}embed edit <message_id> <title> | <description>\``);
    }
    const embed = new import_discord3.EmbedBuilder().setColor(5793266).setTitle(title).setDescription(desc).setTimestamp();
    return message.channel.send({ embeds: [embed] });
  }
  if (command === "announce" || command === "announcement") {
    if (!guild || !member) return;
    if (!isManager) {
      return message.reply("\u26D4 You need **Manage Server** permissions to broadcast announcements.");
    }
    const channelMention = message.mentions.channels.first();
    let targetChannel = channelMention || message.channel;
    let announcementContent = "";
    let isTypable = false;
    if (args[1]?.toLowerCase() === "ideas" || args[1]?.toLowerCase() === "typable") {
      isTypable = true;
      targetChannel = message.mentions.channels.first() || message.channel;
      announcementContent = args.slice(2).filter((a) => !a.startsWith("<#")).join(" ").trim();
    } else {
      if (channelMention) {
        announcementContent = args.slice(1).filter((a) => !a.startsWith("<#")).join(" ").trim();
      } else {
        announcementContent = args.slice(1).join(" ").trim();
      }
    }
    if (!announcementContent) {
      return message.reply(
        `\u{1F4A1} **Usage:**
\u2022 \`${prefix}announce #channel <your announcement>\` \u2014 Standard announcement
\u2022 \`${prefix}announce ideas #channel <your announcement>\` \u2014 Typable announcement with discussion thread for ideas!`
      );
    }
    const announcementId = import_crypto.default.randomUUID();
    let components = void 0;
    if (isTypable) {
      components = [
        new import_discord3.ActionRowBuilder().addComponents(
          new import_discord3.ButtonBuilder().setCustomId(`announcement_idea_${announcementId}`).setLabel("\u{1F4A1} Type Your Idea / Feedback").setStyle(import_discord3.ButtonStyle.Primary).setEmoji("\u{1F4A1}")
        )
      ];
    }
    const files = [];
    let attachedImageUrl = null;
    if (message.attachments.size > 0) {
      const att = message.attachments.first();
      files.push(new import_discord3.AttachmentBuilder(att.url, { name: att.name || "announcement.png" }));
      attachedImageUrl = att.url;
    } else {
      const urlMatch = announcementContent.match(/(https?:\/\/\S+\.(?:png|jpe?g|gif|webp)(?:\?\S*)?)$/i);
      if (urlMatch) {
        attachedImageUrl = urlMatch[1];
        files.push(new import_discord3.AttachmentBuilder(attachedImageUrl, { name: "announcement.gif" }));
        announcementContent = announcementContent.replace(urlMatch[0], "").trim();
      }
    }
    try {
      const sentMsg = await targetChannel.send({
        content: announcementContent || void 0,
        files: files.length > 0 ? files : void 0,
        components
      });
      let createdThreadId = null;
      let createdAdminChannelId = null;
      if (isTypable) {
        try {
          const thread = await sentMsg.startThread({
            name: "\u{1F4AC} Event Ideas / Discussion",
            autoArchiveDuration: 1440
          });
          createdThreadId = thread.id;
          await thread.send({
            content: `\u{1F44B} **Welcome to the discussion thread for this announcement!**
Type your event ideas, thoughts, and suggestions below, or click the **\u{1F4A1} Type Your Idea** button above to submit feedback directly! \u{1F447}`
          });
        } catch (threadErr) {
          console.warn("[Bot:AnnounceTextThread] Notice: Could not start thread:", threadErr?.message);
        }
        try {
          const adminChan = await ensureAdminIdeasChannel(
            guild,
            { id: announcementId, channelId: targetChannel.id, title: "Broadcast Announcement" },
            "event-ideas"
          );
          createdAdminChannelId = adminChan?.id || null;
        } catch (adminChanErr) {
          console.warn("[Bot:AnnounceTextAdminChan] Notice: Could not create admin channel:", adminChanErr?.message);
        }
      }
      await prisma.announcement.create({
        data: {
          id: announcementId,
          guildId: guild.id,
          channelId: targetChannel.id,
          title: "Broadcast Announcement",
          content: announcementContent,
          embed: attachedImageUrl ? JSON.stringify({ imageUrl: attachedImageUrl }) : null,
          status: "PUBLISHED",
          publishedAt: /* @__PURE__ */ new Date(),
          messageId: sentMsg.id,
          allowTyping: isTypable,
          threadName: isTypable ? "\u{1F4AC} Event Ideas / Discussion" : null,
          threadId: createdThreadId,
          adminChannelId: createdAdminChannelId
        }
      });
      return message.reply(
        `\u2705 **Announcement Published!** Sent to <#${targetChannel.id}>${createdThreadId ? ` with discussion thread <#${createdThreadId}>` : ""}${createdAdminChannelId ? ` and private admin log <#${createdAdminChannelId}>` : ""}.`
      );
    } catch (err) {
      return message.reply(`\u274C Failed to send announcement: ${err.message}`);
    }
  }
  if (command === "watch" || command === "movie" || command === "movienight") {
    if (!guild || !member) return;
    const voiceChannel = member.voice?.channel;
    if (!voiceChannel || voiceChannel.type !== import_discord3.ChannelType.GuildVoice && voiceChannel.type !== import_discord3.ChannelType.GuildStageVoice) {
      return message.reply(
        `\u26A0\uFE0F **You must be in a voice channel first!**
Join a voice channel and type \`${prefix}watch\` to launch a crystal-clear movie or YouTube watch party with zero quality drops!`
      );
    }
    const activityArg = args[1]?.toLowerCase();
    let activity = DISCORD_ACTIVITIES.WATCH_TOGETHER;
    if (activityArg?.includes("vplayer") || activityArg?.includes("official")) {
      activity = DISCORD_ACTIVITIES.VPLAYER_TOGETHER;
    } else if (activityArg?.includes("gartic")) {
      activity = DISCORD_ACTIVITIES.GARTIC_PHONE;
    } else if (activityArg?.includes("chess")) {
      activity = DISCORD_ACTIVITIES.CHESS_IN_THE_PARK;
    } else if (activityArg?.includes("putt") || activityArg?.includes("golf")) {
      activity = DISCORD_ACTIVITIES.PUTT_PARTY;
    }
    try {
      const inviteData = await createDiscordActivityInvite(voiceChannel.id, activity.id);
      const qualityInfo = await optimizeVoiceChannelForCinema(voiceChannel.id, { guildId: guild.id }).catch(() => null);
      const bitrateKbps = qualityInfo?.newBitrate ? Math.round(qualityInfo.newBitrate / 1e3) : 96;
      const embed = new import_discord3.EmbedBuilder().setColor(15401984).setTitle(`\u{1F3AC} Cinema Lounge & Watch Party: ${activity.name}`).setDescription(
        `Stream movies, anime, and videos with friends in <#${voiceChannel.id}> with **zero video quality loss**, **no frame stuttering**, and **uncapped audio**!

\u{1F4FA} **Activity:** ${activity.emoji} **${activity.name}**
\u{1F50A} **Channel Audio Bitrate:** **${bitrateKbps} kbps** (Uncapped HD)
\u{1F3A5} **Video Quality Mode:** **FULL High-Definition (Resolution Lock enabled)**

\u{1F449} **Click the button below to launch the player directly in your Voice Channel!**`
      ).addFields(
        {
          name: "\u{1F31F} Why Watch Without Screen-Sharing?",
          value: "\u2022 **Native Source Resolution:** Streams in 1080p/4K directly from source to each viewer.\n\u2022 **Zero Black Screen:** Completely bypasses DRM hardware-acceleration black screens.\n\u2022 **Synced Controls:** Anyone in the VC can pause, play, or scrub forward together in exact sync!"
        },
        {
          name: "\u{1F6E1}\uFE0F Streaming from Browser / Screen Share?",
          value: "If you screen share a browser window (Netflix, Prime, Anime), turn off **Hardware Acceleration** (`Settings > System > Use graphics acceleration when available -> OFF`) to prevent Discord's black screen!"
        }
      ).setFooter({ text: "Paradox Cinema \u2022 Uncapped Quality Watch Party" }).setTimestamp();
      const row = new import_discord3.ActionRowBuilder().addComponents(
        new import_discord3.ButtonBuilder().setLabel(`\u{1F680} Launch ${activity.name}`).setStyle(import_discord3.ButtonStyle.Link).setURL(inviteData.inviteUrl),
        new import_discord3.ButtonBuilder().setLabel("\u{1F37F} Join Voice Channel").setStyle(import_discord3.ButtonStyle.Link).setURL(`https://discord.com/channels/${guild.id}/${voiceChannel.id}`),
        new import_discord3.ButtonBuilder().setLabel("\u{1F3A5} Open Web Theater").setStyle(import_discord3.ButtonStyle.Link).setURL(`${appUrl}/dashboard/${guild.id}/theater`)
      );
      return message.reply({ embeds: [embed], components: [row] });
    } catch (err) {
      return message.reply(`\u274C **Failed to launch Watch Party:** ${err.message}`);
    }
  }
  if (command === "cinema" || command === "moviemode") {
    if (!guild || !member) return;
    const voiceChannel = member.voice?.channel;
    if (!voiceChannel || voiceChannel.type !== import_discord3.ChannelType.GuildVoice && voiceChannel.type !== import_discord3.ChannelType.GuildStageVoice) {
      return message.reply(
        `\u26A0\uFE0F **You must be in a voice channel first!**
Join a voice channel and type \`${prefix}cinema\` to optimize bitrate and video quality!`
      );
    }
    try {
      const result = await optimizeVoiceChannelForCinema(voiceChannel.id, {
        guildId: guild.id,
        videoQualityMode: 2
      });
      const oldKbps = result.oldBitrate ? Math.round(result.oldBitrate / 1e3) : 64;
      const newKbps = Math.round(result.newBitrate / 1e3);
      const embed = new import_discord3.EmbedBuilder().setColor(5763719).setTitle("\u{1F37F} Voice Channel Cinema Mode Activated").setDescription(
        `Successfully optimized **<#${voiceChannel.id}>** for high-fidelity movie and video streaming!

\u{1F50A} **Audio Bitrate:** **${newKbps} kbps** (Upgraded from ${oldKbps} kbps)
\u{1F3AC} **Video Quality Mode:** **FULL High-Definition (Resolution Lock enabled)**`
      ).addFields(
        {
          name: "\u{1F6E1}\uFE0F Step 1: Prevent Discord Black Screen (DRM Fix)",
          value: "When streaming Netflix, Disney+, Prime Video, or anime sites in Discord:\n1. Open Chrome, Brave, or Edge **Settings** \u2699\uFE0F\n2. Search for **Hardware Acceleration** (under System)\n3. Turn **OFF** *'Use graphics acceleration when available'*\n4. Relaunch browser \u2014 black screen is permanently gone!"
        },
        {
          name: "\u{1F3A7} Step 2: Unmuffled Movie Audio",
          value: "In Discord **User Settings > Voice & Video**:\n\u2022 Set **Noise Suppression** to **None** or **Standard** (disable *Krisp*, which mistakenly cuts out movie soundtracks and whisper dialogue!)\n\u2022 Enable **High Packet Priority (Quality of Service)** for lag-free audio."
        },
        {
          name: "\u{1F4FA} Step 3: Stream Settings",
          value: "\u2022 Share the **Application Window** (not Entire Screen) for crisp text & 0 frame tearing.\n\u2022 Choose **Source** resolution and **60 FPS** (or 30 FPS for cinematic films to save bandwidth)."
        }
      ).setFooter({ text: "Paradox Cinema Optimizer \u2022 Maximum Bitrate & Full Video Quality" }).setTimestamp();
      const row = new import_discord3.ActionRowBuilder().addComponents(
        new import_discord3.ButtonBuilder().setLabel("\u{1F37F} Join Voice Channel").setStyle(import_discord3.ButtonStyle.Link).setURL(`https://discord.com/channels/${guild.id}/${voiceChannel.id}`),
        new import_discord3.ButtonBuilder().setLabel("\u{1F3A5} Open Web Theater").setStyle(import_discord3.ButtonStyle.Link).setURL(`${appUrl}/dashboard/${guild.id}/theater`)
      );
      return message.reply({ embeds: [embed], components: [row] });
    } catch (err) {
      return message.reply(`\u274C **Failed to optimize voice channel:** ${err.message}`);
    }
  }
  if (command === "massrole") {
    const canManageRoles = member?.permissions.has(import_discord3.PermissionsBitField.Flags.ManageRoles) || member?.permissions.has(import_discord3.PermissionsBitField.Flags.Administrator);
    if (!canManageRoles || !guild) {
      return message.reply("\u26D4 You need **Manage Roles** permissions to create roles.");
    }
    const rawBody = message.content.slice(prefix.length + command.length).trim();
    if (!rawBody) {
      return message.reply(
        `Usage: \`${prefix}massrole\` followed by lines like:
\`\`\`
Cotton Candy, #FF9A9E, #FECFEF
Lavender Mist, #C3B1E1, #E0C3FC
\`\`\`
Or run \`/massrole\` for an interactive popup!`
      );
    }
    const entries = parseMassRoleInput(rawBody, "AUTO");
    if (entries.length === 0) {
      return message.reply("\u274C No valid roles found. Use format: `Role Name, #Color1, #Color2` (one per line).");
    }
    const statusMsg = await message.reply(`\u23F3 Creating **${Math.min(entries.length, 50)}** roles...`);
    const result = await executeMassRoleCreation(guild.id, entries);
    const embed = buildMassRoleSummaryEmbed(guild.name, result, entries.length);
    return statusMsg.edit({ content: "", embeds: [embed] });
  }
  if (command === "dashboard") {
    return message.reply(`Manage Paradox in the web dashboard: ${appUrl}/dashboard/${guild?.id}`);
  }
}
function buildMassRoleSummaryEmbed(guildName, result, totalRequested) {
  const createdMentions = result.created.map((r) => `<@&${r.id}>`);
  let createdListStr = createdMentions.join(" \u2022 ");
  if (createdListStr.length > 1e3) {
    createdListStr = `${createdMentions.slice(0, 25).join(" \u2022 ")}
*...and ${createdMentions.length - 25} more!*`;
  }
  const embed = new import_discord3.EmbedBuilder().setColor(result.created[0]?.color || 5763719).setTitle(`\u{1F3A8} Mass Role Creation Complete (${result.created.length}/${Math.min(totalRequested, 50)})`).setDescription(
    result.created.length > 0 ? `Created **${result.created.length}** role(s) in **${guildName}**!` : `No roles were created in **${guildName}**.`
  );
  if (createdListStr) {
    embed.addFields({
      name: "\u2705 Created Roles",
      value: createdListStr
    });
  }
  if (result.failed.length > 0) {
    const failedStr = result.failed.slice(0, 10).map((f) => `\u2022 **${f.name}**: ${f.reason}`).join("\n");
    embed.addFields({
      name: `\u274C Failed (${result.failed.length})`,
      value: failedStr.slice(0, 1024)
    });
  }
  if (result.warnings.length > 0) {
    embed.addFields({
      name: "\u26A0\uFE0F Discord Server Notes",
      value: result.warnings.map((w) => `\u2022 ${w}`).join("\n").slice(0, 1024)
    });
  }
  if (totalRequested > 50) {
    embed.setFooter({ text: "Note: Batches are capped at 50 roles per command for Discord rate-limit safety." });
  }
  return embed;
}

// src/bot/services/ensureDb.ts
async function ensureDatabaseSchema(prisma2) {
  try {
    console.log("[Database] Checking and ensuring database tables exist...");
    await prisma2.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "User" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "username" TEXT NOT NULL,
        "discriminator" TEXT,
        "avatar" TEXT,
        "accessToken" TEXT,
        "refreshToken" TEXT,
        "tokenExpiresAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma2.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "GuildConfig" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "icon" TEXT,
        "botJoined" BOOLEAN NOT NULL DEFAULT true,
        "prefix" TEXT NOT NULL DEFAULT '$',
        "videoFixerEnabled" BOOLEAN NOT NULL DEFAULT true,
        "videoFixerProviders" TEXT NOT NULL DEFAULT '["twitter","tiktok","instagram","reddit","bluesky","threads"]',
        "videoFixerIgnoredChannels" TEXT NOT NULL DEFAULT '[]',
        "videoFixerDeleteButton" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma2.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ReactionRole" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "guildId" TEXT NOT NULL REFERENCES "GuildConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "channelId" TEXT NOT NULL,
        "messageId" TEXT NOT NULL,
        "emoji" TEXT NOT NULL,
        "roleId" TEXT NOT NULL,
        "roleName" TEXT NOT NULL,
        "description" TEXT,
        "type" TEXT NOT NULL DEFAULT 'REACTION',
        "mode" TEXT NOT NULL DEFAULT 'TOGGLE',
        "requiredRoleId" TEXT,
        "imageUrl" TEXT,
        "bannerUrl" TEXT,
        "confirmGif" TEXT,
        "buttonStyle" TEXT DEFAULT 'PRIMARY',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma2.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "EmbedTemplate" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "guildId" TEXT NOT NULL REFERENCES "GuildConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "name" TEXT NOT NULL DEFAULT 'Untitled Embed',
        "title" TEXT,
        "description" TEXT,
        "url" TEXT,
        "color" TEXT DEFAULT '#5865F2',
        "authorName" TEXT,
        "authorUrl" TEXT,
        "authorIconUrl" TEXT,
        "footerText" TEXT,
        "footerIconUrl" TEXT,
        "timestamp" BOOLEAN NOT NULL DEFAULT false,
        "thumbnailUrl" TEXT,
        "imageUrl" TEXT,
        "fields" TEXT NOT NULL DEFAULT '[]',
        "lastPublishedChannelId" TEXT,
        "lastPublishedMessageId" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma2.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AuditLog" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "guildId" TEXT NOT NULL REFERENCES "GuildConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "userId" TEXT NOT NULL,
        "action" TEXT NOT NULL,
        "details" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma2.$executeRawUnsafe(`
      ALTER TABLE "GuildConfig" ADD COLUMN IF NOT EXISTS "videoFixerDeleteButton" BOOLEAN DEFAULT true;
    `).catch(() => null);
    await prisma2.$executeRawUnsafe(`
      ALTER TABLE "ReactionRole" ADD COLUMN IF NOT EXISTS "mode" TEXT DEFAULT 'TOGGLE';
    `).catch(() => null);
    await prisma2.$executeRawUnsafe(`
      ALTER TABLE "ReactionRole" ADD COLUMN IF NOT EXISTS "requiredRoleId" TEXT;
    `).catch(() => null);
    await prisma2.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "ReactionRole_guildId_idx" ON "ReactionRole"("guildId");
    `).catch(() => null);
    await prisma2.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "ReactionRole_messageId_idx" ON "ReactionRole"("messageId");
    `).catch(() => null);
    await prisma2.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "EmbedTemplate_guildId_idx" ON "EmbedTemplate"("guildId");
    `).catch(() => null);
    await prisma2.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "AuditLog_guildId_idx" ON "AuditLog"("guildId");
    `).catch(() => null);
    console.log("[Database] Specialist tables and indexes are ready!");
  } catch (err) {
    console.error("[Database] Automatic schema verification warning:", err);
  }
}

// src/bot/events/ready.ts
async function onReady(client) {
  if (!client.user) return;
  console.log(`[Bot] Successfully connected to Discord Gateway as ${client.user.tag} (ID: ${client.user.id})`);
  client.user.setActivity("Managing servers & video embeds", { type: import_discord5.ActivityType.Custom });
  try {
    if (client.application) {
      console.log(`[Bot] Registering slash commands globally with Discord...`);
      await client.application.commands.set(SLASH_COMMANDS_DATA);
      console.log(`[Bot] Successfully registered ${SLASH_COMMANDS_DATA.length} global slash commands!`);
      const connectedGuilds = await client.guilds.fetch().catch(() => null);
      if (connectedGuilds) {
        for (const [gId, oauthGuild] of connectedGuilds) {
          try {
            const guildObj = await oauthGuild.fetch();
            await guildObj.commands.set(SLASH_COMMANDS_DATA);
            console.log(`[Bot] \u26A1 Instant slash commands deployed to: "${guildObj.name}"`);
          } catch (gErr) {
            console.warn(`[Bot] Could not push instant commands to "${oauthGuild.name}": ${gErr.message}`);
          }
        }
      }
    }
  } catch (err) {
    console.error("[Bot] Failed to register slash commands:", err);
  }
  await ensureDatabaseSchema(prisma);
  try {
    const guilds = await client.guilds.fetch();
    console.log(`[Bot] Synchronizing ${guilds.size} connected guild(s) with database...`);
    for (const oauthGuild of Array.from(guilds.values())) {
      await prisma.guildConfig.upsert({
        where: { id: oauthGuild.id },
        update: {
          name: oauthGuild.name,
          icon: oauthGuild.icon,
          botJoined: true
        },
        create: {
          id: oauthGuild.id,
          name: oauthGuild.name,
          icon: oauthGuild.icon,
          botJoined: true
        }
      });
    }
    console.log(`[Bot] Guild synchronization complete.`);
  } catch (err) {
    console.error("[Bot] Failed to sync guilds on ready:", err);
  }
}

// src/bot/events/messageCreate.ts
var import_discord6 = require("discord.js");

// src/bot/services/videoTransformer.ts
function extractAndTransformVideoUrls(content, enabledProviders = ["twitter", "tiktok", "instagram", "reddit", "bluesky", "threads"]) {
  if (!content || typeof content !== "string") return [];
  const results = [];
  const activeProviders = new Set(enabledProviders);
  const urlRegex = /(?<!<)\bhttps?:\/\/[^\s<>]+(?!\>)/gi;
  const matches = content.match(urlRegex);
  if (!matches) return [];
  for (const rawUrl of matches) {
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.toLowerCase();
      const pathname = parsed.pathname;
      if (activeProviders.has("twitter")) {
        const isTwitter = host === "twitter.com" || host === "www.twitter.com" || host === "x.com" || host === "www.x.com";
        const isAlreadyTransformed = host.includes("fxtwitter") || host.includes("vxtwitter") || host.includes("fixupx");
        if (isTwitter && !isAlreadyTransformed) {
          const statusMatch = pathname.match(/^\/([a-zA-Z0-9_]+)\/status\/([0-9]+)/);
          if (statusMatch) {
            const transformed = new URL(rawUrl);
            transformed.hostname = "fxtwitter.com";
            results.push({
              originalUrl: rawUrl,
              transformedUrl: transformed.toString(),
              provider: "twitter"
            });
            continue;
          }
        }
      }
      if (activeProviders.has("tiktok")) {
        const isStandardTikTok = host === "tiktok.com" || host === "www.tiktok.com";
        const isShortTikTok = host === "vm.tiktok.com" || host === "vt.tiktok.com";
        const isAlreadyTransformed = host.includes("tiktxk") || host.includes("vxtiktok");
        if (!isAlreadyTransformed) {
          if (isStandardTikTok && (pathname.includes("/video/") || pathname.includes("/photo/"))) {
            const transformed = new URL(rawUrl);
            transformed.hostname = "tiktxk.com";
            results.push({
              originalUrl: rawUrl,
              transformedUrl: transformed.toString(),
              provider: "tiktok"
            });
            continue;
          } else if (isShortTikTok && pathname.length > 1) {
            const transformed = new URL(rawUrl);
            transformed.hostname = "tiktxk.com";
            results.push({
              originalUrl: rawUrl,
              transformedUrl: transformed.toString(),
              provider: "tiktok"
            });
            continue;
          }
        }
      }
      if (activeProviders.has("instagram")) {
        const isInstagram = host === "instagram.com" || host === "www.instagram.com";
        const isAlreadyTransformed = host.includes("fxinstagram") || host.includes("ddinstagram") || host.includes("vxinstagram");
        if (isInstagram && !isAlreadyTransformed) {
          const instaMatch = pathname.match(/^\/(reel|p|tv)\/([a-zA-Z0-9_-]+)/);
          if (instaMatch) {
            const transformed = new URL(rawUrl);
            transformed.hostname = "fxinstagram.com";
            transformed.search = "";
            results.push({
              originalUrl: rawUrl,
              transformedUrl: transformed.toString(),
              provider: "instagram"
            });
            continue;
          }
        }
      }
      if (activeProviders.has("reddit")) {
        const isReddit = host === "reddit.com" || host === "www.reddit.com" || host === "old.reddit.com";
        const isAlreadyTransformed = host.includes("rxddit");
        if (isReddit && !isAlreadyTransformed) {
          const redditMatch = pathname.match(/^\/r\/([a-zA-Z0-9_]+)\/comments\/([a-zA-Z0-9]+)/);
          if (redditMatch) {
            const transformed = new URL(rawUrl);
            transformed.hostname = "rxddit.com";
            results.push({
              originalUrl: rawUrl,
              transformedUrl: transformed.toString(),
              provider: "reddit"
            });
            continue;
          }
        }
      }
      if (activeProviders.has("bluesky")) {
        const isBluesky = host === "bsky.app" || host === "www.bsky.app";
        const isAlreadyTransformed = host.includes("bskyx.app") || host.includes("fxbsky");
        if (isBluesky && !isAlreadyTransformed && pathname.includes("/post/")) {
          const transformed = new URL(rawUrl);
          transformed.hostname = "bskyx.app";
          results.push({
            originalUrl: rawUrl,
            transformedUrl: transformed.toString(),
            provider: "bluesky"
          });
          continue;
        }
      }
      if (activeProviders.has("threads")) {
        const isThreads = host === "threads.net" || host === "www.threads.net";
        const isAlreadyTransformed = host.includes("fixthreads");
        if (isThreads && !isAlreadyTransformed && pathname.includes("/post/")) {
          const transformed = new URL(rawUrl);
          transformed.hostname = "fixthreads.net";
          results.push({
            originalUrl: rawUrl,
            transformedUrl: transformed.toString(),
            provider: "threads"
          });
          continue;
        }
      }
    } catch {
      continue;
    }
  }
  return results;
}

// src/bot/events/messageCreate.ts
async function onMessageCreate(message) {
  if (message.author.bot || message.webhookId) return;
  if (!message.guild || !("send" in message.channel)) return;
  const guildId = message.guild.id;
  const channelId = message.channel.id;
  try {
    const config = await prisma.guildConfig.findUnique({
      where: { id: guildId }
    }).catch(() => null);
    const prefix = config?.prefix || "$";
    const isCustomPrefix = message.content.startsWith(prefix);
    const isFallbackPrefix = message.content.startsWith("$") || message.content.startsWith("!") || message.content.startsWith(".");
    const usedPrefix = isCustomPrefix ? prefix : isFallbackPrefix ? message.content[0] : null;
    if (usedPrefix) {
      await handleTextCommand(message, usedPrefix);
      return;
    }
    if (!config || !config.videoFixerEnabled) return;
    let ignoredChannels = [];
    try {
      ignoredChannels = JSON.parse(config.videoFixerIgnoredChannels || "[]");
    } catch {
      ignoredChannels = [];
    }
    if (ignoredChannels.includes(channelId)) return;
    let enabledProviders = ["twitter", "tiktok", "instagram", "reddit", "bluesky", "threads"];
    try {
      if (config.videoFixerProviders) {
        enabledProviders = JSON.parse(config.videoFixerProviders);
      }
    } catch {
      enabledProviders = ["twitter", "tiktok", "instagram", "reddit", "bluesky", "threads"];
    }
    if (enabledProviders.length === 0) return;
    const transformedLinks = extractAndTransformVideoUrls(message.content, enabledProviders);
    if (transformedLinks.length === 0) return;
    const linksList = transformedLinks.map((t) => t.transformedUrl).join("\n");
    const replyText = `\u{1F3A5} **Enhanced Video Embed** (shared by <@${message.author.id}>):
${linksList}`;
    const sendPayload = {
      content: replyText,
      allowedMentions: { users: [] }
    };
    if (config.videoFixerDeleteButton !== false) {
      const row = new import_discord6.ActionRowBuilder().addComponents(
        new import_discord6.ButtonBuilder().setCustomId(`rr_del_video_${message.author.id}`).setLabel("Dismiss Preview").setEmoji("\u{1F5D1}\uFE0F").setStyle(import_discord6.ButtonStyle.Secondary)
      );
      sendPayload.components = [row];
    }
    await message.channel.send(sendPayload);
    const botMember = message.guild.members.me;
    if (botMember && botMember.permissionsIn(message.channel.id).has(import_discord6.PermissionFlagsBits.ManageMessages)) {
      await message.suppressEmbeds(true).catch(() => null);
    }
  } catch (err) {
    console.error(`[Bot:MessageCreate] Error processing message in guild ${guildId}:`, err);
  }
}

// src/bot/services/reactionRoleService.ts
function getEmojiMatchCandidates(reaction) {
  if (reaction.emoji.id) {
    const id = reaction.emoji.id;
    if (reaction.emoji.name) {
      const nameId = `${reaction.emoji.name}:${id}`;
      return [nameId, `<:${nameId}>`, `<a:${nameId}>`, id];
    }
    return [id];
  }
  return [reaction.emoji.name || ""];
}
async function handleReactionAdd(reaction, user) {
  if (user.bot) return { success: false, action: "skipped", error: "User is bot" };
  const message = reaction.message;
  const guild = message.guild;
  if (!guild) return { success: false, action: "skipped", error: "Not in a guild" };
  const emojiCandidates = getEmojiMatchCandidates(reaction);
  try {
    const mapping = await prisma.reactionRole.findFirst({
      where: {
        guildId: guild.id,
        messageId: message.id,
        emoji: { in: emojiCandidates }
      }
    });
    if (!mapping) {
      return { success: false, action: "skipped", error: "No mapping found" };
    }
    const member = await guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      return { success: false, action: "skipped", error: "Guild member not found" };
    }
    const role = await guild.roles.fetch(mapping.roleId).catch(() => null);
    if (!role) {
      console.warn(`[ReactionRoles] Role ${mapping.roleId} not found in guild ${guild.id}.`);
      return { success: false, action: "skipped", error: "Role deleted or not found" };
    }
    const botMember = await guild.members.fetchMe().catch(() => null);
    if (!botMember) {
      return { success: false, action: "skipped", error: "Bot member not found" };
    }
    if (!botMember.permissions.has("ManageRoles")) {
      console.warn(`[ReactionRoles] Bot is missing 'Manage Roles' permission in ${guild.name} (${guild.id})`);
      return { success: false, action: "skipped", error: "Bot lacks Manage Roles permission" };
    }
    if (role.position >= botMember.roles.highest.position) {
      console.warn(
        `[ReactionRoles] Role hierarchy violation: ${role.name} (${role.position}) >= bot highest role (${botMember.roles.highest.position})`
      );
      return {
        success: false,
        action: "skipped",
        error: "Target role is higher than or equal to bot's highest role"
      };
    }
    if (!member.roles.cache.has(role.id)) {
      await member.roles.add(role, "Reaction role assigned");
      return { success: true, action: "added", roleName: role.name };
    }
    return { success: true, action: "skipped", roleName: role.name };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[ReactionRoles] Error assigning role: ${errorMsg}`);
    return { success: false, action: "skipped", error: errorMsg };
  }
}
async function handleReactionRemove(reaction, user) {
  if (user.bot) return { success: false, action: "skipped", error: "User is bot" };
  const message = reaction.message;
  const guild = message.guild;
  if (!guild) return { success: false, action: "skipped", error: "Not in a guild" };
  const emojiCandidates = getEmojiMatchCandidates(reaction);
  try {
    const mapping = await prisma.reactionRole.findFirst({
      where: {
        guildId: guild.id,
        messageId: message.id,
        emoji: { in: emojiCandidates }
      }
    });
    if (!mapping) return { success: false, action: "skipped", error: "No mapping found" };
    const member = await guild.members.fetch(user.id).catch(() => null);
    if (!member) return { success: false, action: "skipped", error: "Guild member not found" };
    const role = await guild.roles.fetch(mapping.roleId).catch(() => null);
    if (!role) return { success: false, action: "skipped", error: "Role not found" };
    const botMember = await guild.members.fetchMe().catch(() => null);
    if (!botMember || !botMember.permissions.has("ManageRoles")) {
      return { success: false, action: "skipped", error: "Bot lacks Manage Roles permission" };
    }
    if (role.position >= botMember.roles.highest.position) {
      return {
        success: false,
        action: "skipped",
        error: "Target role is higher than or equal to bot's highest role"
      };
    }
    if (member.roles.cache.has(role.id)) {
      await member.roles.remove(role, "Reaction role removed");
      return { success: true, action: "removed", roleName: role.name };
    }
    return { success: true, action: "skipped", roleName: role.name };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[ReactionRoles] Error removing role: ${errorMsg}`);
    return { success: false, action: "skipped", error: errorMsg };
  }
}

// src/bot/events/messageReactionAdd.ts
async function onMessageReactionAdd(reaction, user) {
  try {
    if (reaction.partial) {
      await reaction.fetch();
    }
    if (user.partial) {
      await user.fetch();
    }
    if (user.bot) return;
    await handleReactionAdd(reaction, user);
  } catch (err) {
    console.error("[Bot:ReactionAdd] Error handling reaction add:", err);
  }
}

// src/bot/events/messageReactionRemove.ts
async function onMessageReactionRemove(reaction, user) {
  try {
    if (reaction.partial) {
      await reaction.fetch();
    }
    if (user.partial) {
      await user.fetch();
    }
    if (user.bot) return;
    await handleReactionRemove(reaction, user);
  } catch (err) {
    console.error("[Bot:ReactionRemove] Error handling reaction remove:", err);
  }
}

// src/bot/events/interactionCreate.ts
var import_discord7 = require("discord.js");
var recentSubmissions = /* @__PURE__ */ new Map();
async function onInteractionCreate(interaction) {
  if (interaction.isChatInputCommand() || interaction.isMessageContextMenuCommand()) {
    await handleSlashCommand(interaction).catch((err) => {
      console.error("[Bot:SlashCommand] Error executing command:", err);
    });
    return;
  }
  if (!interaction.inGuild() || !interaction.guild) return;
  if (interaction.isButton()) {
    if (interaction.customId.startsWith("rr_del_video_")) {
      const authorId = interaction.customId.replace("rr_del_video_", "");
      const isAuthor = interaction.user.id === authorId;
      const isMod = interaction.memberPermissions?.has(import_discord7.PermissionsBitField.Flags.ManageMessages) || interaction.memberPermissions?.has(import_discord7.PermissionsBitField.Flags.Administrator);
      if (isAuthor || isMod) {
        await interaction.message.delete().catch(() => null);
        return;
      } else {
        return interaction.reply({
          content: "\u274C Only the author who shared this link or server moderators can dismiss this preview.",
          ephemeral: true
        });
      }
    }
    if (interaction.customId.startsWith("rr_role_")) {
      const roleId = interaction.customId.replace("rr_role_", "");
      await handleRoleToggle(interaction, roleId);
      return;
    }
    if (interaction.customId.startsWith("delete_temp_channel_")) {
      const isOwner = interaction.guild?.ownerId === interaction.user.id;
      const isAdmin = interaction.memberPermissions?.has(import_discord7.PermissionsBitField.Flags.Administrator) || interaction.memberPermissions?.has(import_discord7.PermissionsBitField.Flags.ManageGuild);
      if (!isOwner && !isAdmin) {
        return interaction.reply({
          content: "\u274C Only the server owner and administrators can delete this temporary channel.",
          ephemeral: true
        });
      }
      await interaction.reply({
        content: "\u{1F5D1}\uFE0F Closing and deleting this temporary channel in 2 seconds...",
        ephemeral: true
      });
      setTimeout(async () => {
        await interaction.channel?.delete("Temporary announcement ideas channel closed by admin").catch(() => null);
      }, 2e3);
      return;
    }
    if (interaction.customId.startsWith("announcement_idea_")) {
      const announcementId = interaction.customId.replace("announcement_idea_", "");
      const modal = new import_discord7.ModalBuilder().setCustomId(`announcement_modal_${announcementId}`).setTitle("\u{1F4A1} Submit Your Idea").addComponents(
        new import_discord7.ActionRowBuilder().addComponents(
          new import_discord7.TextInputBuilder().setCustomId("idea_text").setLabel("Your Idea / Suggestion").setStyle(import_discord7.TextInputStyle.Paragraph).setPlaceholder("Type your ideas, thoughts, or suggestions below...").setMinLength(2).setMaxLength(1e3).setRequired(true)
        )
      );
      return await interaction.showModal(modal);
    }
  } else if (interaction.isModalSubmit()) {
    if (interaction.customId.startsWith("massrole_modal_")) {
      const guild = interaction.guild;
      if (!guild) {
        return interaction.reply({ content: "\u274C This can only be used inside a server.", ephemeral: true });
      }
      const canManageRoles = interaction.memberPermissions?.has(import_discord7.PermissionsBitField.Flags.ManageRoles) || interaction.memberPermissions?.has(import_discord7.PermissionsBitField.Flags.Administrator);
      if (!canManageRoles) {
        return interaction.reply({
          content: "\u26D4 You need **Manage Roles** permissions to create roles.",
          ephemeral: true
        });
      }
      const [, , styleChoice, hoistFlag, mentionableFlag] = interaction.customId.split("_");
      const rawList = interaction.fields.getTextInputValue("roles_list")?.trim() || "";
      await interaction.deferReply({ ephemeral: true }).catch(() => null);
      const entries = parseMassRoleInput(rawList, styleChoice || "AUTO");
      if (entries.length === 0) {
        return interaction.editReply({
          content: "\u274C No valid roles found. Use format: `Role Name, #Color1, #Color2` (one per line)."
        });
      }
      const result = await executeMassRoleCreation(guild.id, entries, {
        hoist: hoistFlag === "1",
        mentionable: mentionableFlag === "1"
      });
      const embed = buildMassRoleSummaryEmbed(guild.name, result, entries.length);
      return interaction.editReply({ embeds: [embed] });
    }
    if (interaction.customId.startsWith("announcement_modal_")) {
      const announcementId = interaction.customId.replace("announcement_modal_", "");
      const ideaText = interaction.fields.getTextInputValue("idea_text")?.trim();
      await interaction.deferReply({ ephemeral: true }).catch(() => null);
      if (!ideaText) {
        return interaction.editReply({
          content: "\u274C Idea text cannot be empty."
        });
      }
      const dedupKey = `${interaction.user.id}_${announcementId}_${ideaText}`;
      const lastSubmit = recentSubmissions.get(dedupKey);
      if (lastSubmit && Date.now() - lastSubmit < 6e3) {
        return interaction.editReply({
          content: "\u2705 You have already submitted this response! Thank you for your feedback."
        });
      }
      recentSubmissions.set(dedupKey, Date.now());
      setTimeout(() => recentSubmissions.delete(dedupKey), 6e4);
      try {
        const announcement = await prisma.announcement.findUnique({
          where: { id: announcementId }
        });
        if (!announcement) {
          return interaction.editReply({
            content: "\u26A0\uFE0F Announcement record not found."
          });
        }
        const avatarUrl = interaction.user.displayAvatarURL({ extension: "png", size: 256 });
        const userTag = interaction.user.tag || interaction.user.username;
        await prisma.announcementResponse.create({
          data: {
            announcementId: announcement.id,
            userId: interaction.user.id,
            userTag,
            userAvatar: avatarUrl,
            content: ideaText
          }
        });
        if (interaction.guild) {
          try {
            const adminChannel = await ensureAdminIdeasChannel(
              interaction.guild,
              announcement,
              announcement.threadName || announcement.title || void 0
            );
            if (adminChannel && "send" in adminChannel) {
              const submissionEmbed = new import_discord7.EmbedBuilder().setColor(16096779).setAuthor({
                name: `${userTag} (@${interaction.user.username})`,
                iconURL: avatarUrl
              }).setTitle("\u{1F4A1} New Submission Received").addFields(
                {
                  name: "\u{1F464} Submitter",
                  value: `<@${interaction.user.id}> (\`${userTag}\`)`,
                  inline: true
                },
                {
                  name: "\u{1F194} User ID",
                  value: `\`${interaction.user.id}\``,
                  inline: true
                },
                {
                  name: "\u{1F4E2} Source Announcement",
                  value: announcement.messageId ? `[Jump to Message](https://discord.com/channels/${interaction.guild.id}/${announcement.channelId}/${announcement.messageId})` : `<#${announcement.channelId}>`,
                  inline: true
                },
                {
                  name: "\u{1F4DD} Submission Content",
                  value: ideaText.length > 1e3 ? `${ideaText.slice(0, 995)}...` : ideaText
                }
              ).setFooter({ text: "Paradox \u2022 Private Admin Response Log" }).setTimestamp();
              await adminChannel.send({ embeds: [submissionEmbed] });
            }
          } catch (adminChanErr) {
            console.warn("[Bot:AnnouncementIdea] Notice: Could not post to admin channel:", adminChanErr?.message);
          }
        }
        if (announcement.threadId && interaction.guild) {
          try {
            const thread = await interaction.guild.channels.fetch(announcement.threadId).catch(() => null);
            if (thread && "send" in thread) {
              await thread.send({
                content: `\u{1F4A1} **New Idea from <@${interaction.user.id}>:**
> ${ideaText.replace(/\n/g, "\n> ")}`
              });
            }
          } catch (err) {
            console.warn("[Bot:AnnouncementIdea] Notice: Could not forward to thread:", err?.message);
          }
        }
        return interaction.editReply({
          content: `\u2705 **Thank you, <@${interaction.user.id}>!** Your idea has been securely sent to the server admins and owner!`
        });
      } catch (err) {
        console.error("[Bot:AnnouncementModal] Error saving idea:", err);
        return interaction.editReply({
          content: "\u274C Failed to submit your idea. Please try again."
        });
      }
    }
  } else if (interaction.isStringSelectMenu()) {
    if (interaction.customId.startsWith("rr_select_")) {
      const selectedRoleId = interaction.values[0];
      if (selectedRoleId) {
        await handleRoleToggle(interaction, selectedRoleId);
      }
    }
  }
}
async function handleRoleToggle(interaction, roleId) {
  try {
    const guild = interaction.guild;
    const member = interaction.member;
    if (!member || !guild) {
      return interaction.reply({
        content: "Could not retrieve your server member profile.",
        ephemeral: true
      });
    }
    const role = await guild.roles.fetch(roleId).catch(() => null);
    if (!role) {
      return interaction.reply({
        content: "\u26A0\uFE0F The selected role no longer exists in this server.",
        ephemeral: true
      });
    }
    const botMember = await guild.members.fetchMe().catch(() => null);
    if (!botMember || !botMember.permissions.has(import_discord7.PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({
        content: "\u26A0\uFE0F The bot lacks the **Manage Roles** permission to assign this role.",
        ephemeral: true
      });
    }
    if (role.position >= botMember.roles.highest.position) {
      return interaction.reply({
        content: `\u26A0\uFE0F Role Hierarchy Conflict: **${role.name}** is positioned higher than or equal to the bot's highest role. An administrator must move the bot's role above **${role.name}**.`,
        ephemeral: true
      });
    }
    const messageId = interaction.message?.id;
    let mapping = null;
    if (messageId) {
      mapping = await prisma.reactionRole.findFirst({
        where: {
          guildId: guild.id,
          roleId: role.id,
          messageId
        }
      });
    }
    if (!mapping) {
      mapping = await prisma.reactionRole.findFirst({
        where: {
          guildId: guild.id,
          roleId: role.id
        }
      });
    }
    const mode = mapping?.mode || "TOGGLE";
    if (mapping?.requiredRoleId && !member.roles.cache.has(mapping.requiredRoleId)) {
      return interaction.reply({
        content: `\u{1F512} **Prerequisite Required:** You must have the <@&${mapping.requiredRoleId}> role before you can claim **${role.name}**.`,
        ephemeral: true
      });
    }
    const hasRole = member.roles.cache.has(role.id);
    if (mode === "VERIFY") {
      if (hasRole) {
        return interaction.reply({
          content: `\u2705 You have already verified and claimed the **${role.name}** role.`,
          ephemeral: true
        });
      }
      await member.roles.add(role, "Paradox Verification role claim");
      return sendRoleClaimResponse(interaction, role, mapping);
    }
    if (mode === "REVERSED") {
      if (hasRole) {
        await member.roles.remove(role, "Paradox Reversed role unclaim");
        return sendRoleRemoveResponse(interaction, role, mapping);
      } else {
        return interaction.reply({
          content: `\u2139\uFE0F You do not currently have the **${role.name}** role.`,
          ephemeral: true
        });
      }
    }
    if (mode === "UNIQUE") {
      if (hasRole) {
        await member.roles.remove(role, "Paradox Unique role toggle");
        return sendRoleRemoveResponse(interaction, role, mapping);
      } else {
        const removedNames = [];
        const targetMessageId = mapping?.messageId || interaction.message?.id;
        if (targetMessageId) {
          const siblingMappings = await prisma.reactionRole.findMany({
            where: {
              guildId: guild.id,
              messageId: targetMessageId,
              roleId: { not: role.id }
            }
          });
          for (const sib of siblingMappings) {
            if (member.roles.cache.has(sib.roleId)) {
              const sibRole = guild.roles.cache.get(sib.roleId) || await guild.roles.fetch(sib.roleId).catch(() => null);
              if (sibRole) removedNames.push(sibRole.name);
              await member.roles.remove(sib.roleId, "Paradox Unique mode swap").catch(() => null);
            }
          }
        }
        if (interaction.message?.components) {
          for (const row of interaction.message.components) {
            if ("components" in row && Array.isArray(row.components)) {
              for (const comp of row.components) {
                if (comp.customId && comp.customId.startsWith("rr_role_")) {
                  const compRoleId = comp.customId.replace("rr_role_", "");
                  if (compRoleId !== role.id && member.roles.cache.has(compRoleId)) {
                    const sibRole = guild.roles.cache.get(compRoleId) || await guild.roles.fetch(compRoleId).catch(() => null);
                    if (sibRole && !removedNames.includes(sibRole.name)) {
                      removedNames.push(sibRole.name);
                    }
                    await member.roles.remove(compRoleId, "Paradox Unique mode swap").catch(() => null);
                  }
                }
              }
            }
          }
        }
        await member.roles.add(role, "Paradox Unique mode claim");
        return sendRoleClaimResponse(interaction, role, mapping, removedNames);
      }
    }
    if (hasRole) {
      await member.roles.remove(role, "Visual Role Deck unclaim");
      return sendRoleRemoveResponse(interaction, role, mapping);
    } else {
      await member.roles.add(role, "Visual Role Deck claim");
      return sendRoleClaimResponse(interaction, role, mapping);
    }
  } catch (err) {
    console.error("[Bot:RoleInteraction] Error toggling role:", err);
    if (!interaction.replied) {
      return interaction.reply({
        content: "An unexpected error occurred while processing your role selection.",
        ephemeral: true
      });
    }
  }
}
async function sendRoleClaimResponse(interaction, role, mapping, removedNames) {
  let descriptionText = `You have successfully equipped the **${role.name}** role.`;
  if (removedNames && removedNames.length > 0) {
    descriptionText = `\u2728 Equipped **${role.name}**!

\u{1F504} Revoked previous role: **${removedNames.join(", ")}**`;
  } else if (mapping?.description) {
    descriptionText = `You received the **${role.name}** role!

**Perks & Details:**
${mapping.description}`;
  }
  const addEmbed = new import_discord7.EmbedBuilder().setColor(role.color || 5793266).setTitle(`\u2728 Role Equipped: ${role.name}`).setDescription(descriptionText).setTimestamp();
  if (mapping?.imageUrl) {
    addEmbed.setThumbnail(mapping.imageUrl);
  }
  if (mapping?.confirmGif) {
    addEmbed.setImage(mapping.confirmGif);
  } else if (mapping?.imageUrl && !mapping?.confirmGif) {
    addEmbed.setImage(mapping.imageUrl);
  }
  return interaction.reply({
    embeds: [addEmbed],
    ephemeral: true
  });
}
async function sendRoleRemoveResponse(interaction, role, mapping) {
  const removeEmbed = new import_discord7.EmbedBuilder().setColor(15548997).setTitle(`Role Removed: ${role.name}`).setDescription(`You have removed the **${role.name}** role from your profile.`).setTimestamp();
  if (mapping?.imageUrl) {
    removeEmbed.setThumbnail(mapping.imageUrl);
  }
  return interaction.reply({
    embeds: [removeEmbed],
    ephemeral: true
  });
}

// src/bot/events/guildMemberAdd.ts
var import_discord9 = require("discord.js");
async function onGuildMemberAdd(member) {
  if (member.user.bot) return;
  const guildId = member.guild.id;
  try {
    const config = await prisma.guildConfig.findUnique({
      where: { id: guildId }
    }).catch(() => null);
    if (!config) return;
    const userPfp = member.user.displayAvatarURL({ extension: "png", size: 256 });
    const userDisplayName = member.displayName || member.user.globalName || member.user.username;
    const userName = member.user.username;
    const userMention = `<@${member.id}>`;
    const serverName = member.guild.name;
    const memberCount = String(member.guild.memberCount);
    const serverIcon = member.guild.iconURL({ extension: "png", size: 256 }) || "https://cdn.discordapp.com/embed/avatars/0.png";
    const replaceTags = (text) => {
      if (!text) return "";
      let s = text.replace(/{user\.mention}/g, userMention).replace(/{user\.displayName}/gi, userDisplayName).replace(/{user\.display_name}/gi, userDisplayName).replace(/{user\.name}/g, userDisplayName).replace(/{user\.username}/g, userName).replace(/{user\.tag}/g, `@${userName}`).replace(/{user\.handle}/g, `@${userName}`).replace(/{user\.avatar}/g, userPfp).replace(/{user\.pfp}/g, userPfp).replace(/{user\.id}/g, member.id).replace(/{server\.name}/g, serverName).replace(/{server\.member_count}/g, memberCount).replace(/{server\.icon}/g, serverIcon);
      for (const [, ch] of member.guild.channels.cache) {
        if (!ch) continue;
        const escaped = ch.name.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
        const regex = new RegExp(`\\{#[ ]*${escaped}[ ]*\\}`, "gi");
        s = s.replace(regex, `<#${ch.id}>`);
      }
      if (/\{#[^}]+\}/.test(s)) {
        const findChannel = (kw) => member.guild.channels.cache.find(
          (c) => c.isTextBased() && c.name.toLowerCase().includes(kw.toLowerCase())
        );
        const rulesCh = findChannel("rule");
        if (rulesCh) s = s.replace(/\{#[ ]*rules[^}]*[ ]*\}/gi, `<#${rulesCh.id}>`);
        const rolesCh = findChannel("role");
        if (rolesCh) s = s.replace(/\{#[ ]*roles[^}]*[ ]*\}/gi, `<#${rolesCh.id}>`);
        const chatCh = findChannel("chat") || findChannel("general");
        if (chatCh) s = s.replace(/\{#[ ]*(general|chat)[^}]*[ ]*\}/gi, `<#${chatCh.id}>`);
        const announceCh = findChannel("announc");
        if (announceCh) s = s.replace(/\{#[ ]*announc[^}]*[ ]*\}/gi, `<#${announceCh.id}>`);
        s = s.replace(/\{#(\d+)\}/g, "<#$1>");
      }
      return s;
    };
    if (config.welcomeRoleId) {
      await member.roles.add(config.welcomeRoleId).catch((err) => {
        console.warn(`[Bot:Welcome] Failed to assign auto-role ${config.welcomeRoleId} to ${member.user.tag}:`, err.message);
      });
    }
    if (config.welcomeEnabled && config.welcomeChannelId) {
      const channel = member.guild.channels.cache.get(config.welcomeChannelId);
      if (channel && channel.isTextBased()) {
        const messageContent = config.welcomeMessage ? replaceTags(config.welcomeMessage) : void 0;
        let embed = void 0;
        if (config.welcomeEmbed) {
          try {
            const raw = JSON.parse(config.welcomeEmbed);
            embed = new import_discord9.EmbedBuilder();
            if (raw.title) {
              let titleHeader = replaceTags(raw.title);
              titleHeader = titleHeader.replace(/<@!?\d+>/g, `@${userDisplayName}`);
              embed.setTitle(titleHeader);
            }
            if (raw.description) embed.setDescription(replaceTags(raw.description));
            if (raw.color) {
              embed.setColor(parseInt(raw.color.replace("#", ""), 16) || 5793266);
            } else {
              embed.setColor(5793266);
            }
            if (raw.authorName) {
              let authorHeader = replaceTags(raw.authorName);
              authorHeader = authorHeader.replace(/<@!?\d+>/g, `@${userDisplayName}`);
              embed.setAuthor({
                name: authorHeader,
                iconURL: raw.authorIconUrl ? replaceTags(raw.authorIconUrl) : userPfp
              });
            }
            if (raw.thumbnailUrl) {
              const thumb = replaceTags(raw.thumbnailUrl);
              if (thumb.includes("http")) embed.setThumbnail(thumb);
            }
            if (raw.imageUrl) {
              const img = replaceTags(raw.imageUrl);
              if (img.includes("http")) embed.setImage(img);
            }
            if (raw.footerText) {
              embed.setFooter({
                text: replaceTags(raw.footerText),
                iconURL: raw.footerIconUrl ? replaceTags(raw.footerIconUrl) : void 0
              });
            }
            if (raw.fields && Array.isArray(raw.fields) && raw.fields.length > 0) {
              const validFields = raw.fields.map((f) => ({
                name: (replaceTags(f.name) || f.name || "Field").slice(0, 256),
                value: (replaceTags(f.value) || f.value || "\u2014").slice(0, 1024),
                inline: Boolean(f.inline)
              })).filter((f) => f.name.trim().length > 0 && f.value.trim().length > 0);
              if (validFields.length > 0) {
                embed.addFields(validFields);
              }
            }
            if (raw.timestamp) {
              embed.setTimestamp();
            }
          } catch (err) {
            console.error("[Bot:Welcome] Error parsing welcome embed:", err);
          }
        }
        if (messageContent || embed) {
          await channel.send({
            content: messageContent || void 0,
            embeds: embed ? [embed] : void 0
          }).catch((err) => {
            console.error(`[Bot:Welcome] Failed to send welcome message to #${channel.name}:`, err.message);
          });
        }
      }
    }
    if (config.welcomeDmEnabled && config.welcomeDmMessage) {
      const dmText = replaceTags(config.welcomeDmMessage);
      await member.send(dmText).catch(() => {
      });
    }
  } catch (err) {
    console.error("[Bot:Welcome] Error processing guildMemberAdd:", err);
  }
}

// src/bot/events/guildMemberRemove.ts
var import_discord10 = require("discord.js");
async function onGuildMemberRemove(member) {
  if (member.user?.bot) return;
  const guildId = member.guild.id;
  try {
    const config = await prisma.guildConfig.findUnique({
      where: { id: guildId }
    }).catch(() => null);
    if (!config || !config.goodbyeEnabled || !config.goodbyeChannelId) return;
    const channel = member.guild.channels.cache.get(config.goodbyeChannelId);
    if (!channel || !channel.isTextBased()) return;
    const userPfp = member.user ? member.user.displayAvatarURL({ extension: "png", size: 256 }) : "https://cdn.discordapp.com/embed/avatars/0.png";
    const userDisplayName = member.displayName || member.user?.globalName || member.user?.username || "A member";
    const userName = member.user?.username || "A member";
    const serverName = member.guild.name;
    const memberCount = String(member.guild.memberCount);
    const serverIcon = member.guild.iconURL({ extension: "png", size: 256 }) || "https://cdn.discordapp.com/embed/avatars/0.png";
    const replaceTags = (text) => {
      if (!text) return "";
      let s = text.replace(/{user\.mention}/g, `@${userDisplayName}`).replace(/{user\.displayName}/gi, userDisplayName).replace(/{user\.display_name}/gi, userDisplayName).replace(/{user\.name}/g, userDisplayName).replace(/{user\.username}/g, userName).replace(/{user\.tag}/g, `@${userName}`).replace(/{user\.handle}/g, `@${userName}`).replace(/{user\.avatar}/g, userPfp).replace(/{user\.pfp}/g, userPfp).replace(/{user\.id}/g, member.id).replace(/{server\.name}/g, serverName).replace(/{server\.member_count}/g, memberCount).replace(/{server\.icon}/g, serverIcon);
      for (const [, ch] of member.guild.channels.cache) {
        if (!ch) continue;
        const escaped = ch.name.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
        const regex = new RegExp(`\\{#[ ]*${escaped}[ ]*\\}`, "gi");
        s = s.replace(regex, `<#${ch.id}>`);
      }
      if (/\{#[^}]+\}/.test(s)) {
        const findChannel = (kw) => member.guild.channels.cache.find(
          (c) => c.isTextBased() && c.name.toLowerCase().includes(kw.toLowerCase())
        );
        const rulesCh = findChannel("rule");
        if (rulesCh) s = s.replace(/\{#[ ]*rules[^}]*[ ]*\}/gi, `<#${rulesCh.id}>`);
        const chatCh = findChannel("chat") || findChannel("general");
        if (chatCh) s = s.replace(/\{#[ ]*(general|chat)[^}]*[ ]*\}/gi, `<#${chatCh.id}>`);
        s = s.replace(/\{#(\d+)\}/g, "<#$1>");
      }
      return s;
    };
    const messageContent = config.goodbyeMessage ? replaceTags(config.goodbyeMessage) : void 0;
    let embed = void 0;
    if (config.goodbyeEmbed) {
      try {
        const raw = JSON.parse(config.goodbyeEmbed);
        embed = new import_discord10.EmbedBuilder();
        if (raw.title) {
          let titleHeader = replaceTags(raw.title);
          titleHeader = titleHeader.replace(/<@!?\d+>/g, `@${userDisplayName}`);
          embed.setTitle(titleHeader);
        }
        if (raw.description) embed.setDescription(replaceTags(raw.description));
        if (raw.color) {
          embed.setColor(parseInt(raw.color.replace("#", ""), 16) || 14300988);
        } else {
          embed.setColor(14300988);
        }
        if (raw.authorName) {
          let authorHeader = replaceTags(raw.authorName);
          authorHeader = authorHeader.replace(/<@!?\d+>/g, `@${userDisplayName}`);
          embed.setAuthor({
            name: authorHeader,
            iconURL: raw.authorIconUrl ? replaceTags(raw.authorIconUrl) : userPfp
          });
        }
        if (raw.thumbnailUrl) {
          const thumb = replaceTags(raw.thumbnailUrl);
          if (thumb.includes("http")) embed.setThumbnail(thumb);
        }
        if (raw.imageUrl) {
          const img = replaceTags(raw.imageUrl);
          if (img.includes("http")) embed.setImage(img);
        }
        if (raw.footerText) {
          embed.setFooter({
            text: replaceTags(raw.footerText),
            iconURL: raw.footerIconUrl ? replaceTags(raw.footerIconUrl) : void 0
          });
        }
        if (raw.fields && Array.isArray(raw.fields) && raw.fields.length > 0) {
          const validFields = raw.fields.map((f) => ({
            name: (replaceTags(f.name) || f.name || "Field").slice(0, 256),
            value: (replaceTags(f.value) || f.value || "\u2014").slice(0, 1024),
            inline: Boolean(f.inline)
          })).filter((f) => f.name.trim().length > 0 && f.value.trim().length > 0);
          if (validFields.length > 0) {
            embed.addFields(validFields);
          }
        }
        if (raw.timestamp) {
          embed.setTimestamp();
        }
      } catch (err) {
        console.error("[Bot:Goodbye] Error parsing goodbye embed:", err);
      }
    }
    if (messageContent || embed) {
      await channel.send({
        content: messageContent || void 0,
        embeds: embed ? [embed] : void 0
      }).catch((err) => {
        console.error(`[Bot:Goodbye] Failed to send goodbye message to #${channel.name}:`, err.message);
      });
    }
  } catch (err) {
    console.error("[Bot:Goodbye] Error processing guildMemberRemove:", err);
  }
}

// src/bot/index.ts
import_dotenv.default.config();
async function startBot() {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token || token === "your_discord_bot_token_here" || token.startsWith("dummy_")) {
    console.warn("\n=======================================================");
    console.warn("\u26A0\uFE0F  [Bot] DISCORD_BOT_TOKEN is not configured or is a placeholder.");
    console.warn("\u26A0\uFE0F  The Discord Bot client cannot connect to the gateway.");
    console.warn("\u26A0\uFE0F  Please set a valid bot token in your .env file to enable live Discord events.");
    console.warn("=======================================================\n");
    return null;
  }
  const client = createBotClient();
  client.once("ready", () => onReady(client));
  client.on("messageCreate", onMessageCreate);
  client.on("messageReactionAdd", onMessageReactionAdd);
  client.on("messageReactionRemove", onMessageReactionRemove);
  client.on("interactionCreate", onInteractionCreate);
  client.on("guildMemberAdd", onGuildMemberAdd);
  client.on("guildMemberRemove", onGuildMemberRemove);
  client.on("error", (error) => {
    console.error("[Bot] Discord client error encountered:", error.message);
  });
  client.on("warn", (warning) => {
    console.warn("[Bot] Discord client warning:", warning);
  });
  client.on("shardDisconnect", (event, shardId) => {
    console.warn(`[Bot] Shard ${shardId} disconnected with code ${event.code}. Discord.js will attempt reconnection...`);
  });
  client.on("shardReconnecting", (shardId) => {
    console.log(`[Bot] Shard ${shardId} reconnecting to Discord Gateway...`);
  });
  client.on("shardResume", (shardId, replayedEvents) => {
    console.log(`[Bot] Shard ${shardId} resumed connection. Replayed ${replayedEvents} events.`);
  });
  try {
    await client.login(token);
    return client;
  } catch (error) {
    console.error("[Bot] Failed to log in with provided DISCORD_BOT_TOKEN:", error);
    return null;
  }
}
if (require.main === module) {
  startBot().catch((err) => {
    console.error("[Bot] Fatal startup error:", err);
    process.exit(1);
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SLASH_COMMANDS_DATA,
  startBot
});
