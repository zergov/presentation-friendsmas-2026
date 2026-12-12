/* Espace — slide animations.
 *
 * Each <section data-scene="name"> can have a scene below:
 *   enter(slide, ctx)               when the slide becomes current
 *   step(slide, n, ctx, initial)    n = number of visible fragments; initial = true right after enter
 *   leave(slide)                    when we move away
 * Timers created through ctx are cleaned up automatically on leave.
 */
(() => {
	const $ = (sel, root = document) => root.querySelector(sel);
	const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
	const ease = (t) => 1 - Math.pow(1 - t, 3);

	// Groups digits with non-breaking spaces: 2147483647 -> "2 147 483 647"
	const fmt = (n) => (n < 0 ? "−" : "") + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

	function makeCtx() {
		const timeouts = new Set();
		const intervals = new Set();
		let alive = true;
		return {
			timeout(fn, ms) {
				const id = setTimeout(() => { timeouts.delete(id); if (alive) fn(); }, ms);
				timeouts.add(id);
				return id;
			},
			interval(fn, ms) {
				const id = setInterval(() => alive && fn(), ms);
				intervals.add(id);
				return id;
			},
			clear(id) {
				clearTimeout(id);
				clearInterval(id);
				timeouts.delete(id);
				intervals.delete(id);
			},
			// Runs fn(progress 0..1) over ms milliseconds, then onDone.
			animate(ms, fn, onDone) {
				const token = {};
				this._anim = token;
				const start = performance.now();
				const tick = (now) => {
					if (!alive || this._anim !== token) return;
					const p = Math.min(1, (now - start) / ms);
					fn(p);
					if (p < 1) requestAnimationFrame(tick);
					else if (onDone) onDone();
				};
				requestAnimationFrame(tick);
			},
			cancelAnimation() {
				this._anim = null;
			},
			loop(fn) {
				const tick = (now) => {
					if (!alive) return;
					fn(now);
					requestAnimationFrame(tick);
				};
				requestAnimationFrame(tick);
			},
			get alive() {
				return alive;
			},
			dispose() {
				alive = false;
				timeouts.forEach(clearTimeout);
				intervals.forEach(clearInterval);
			},
		};
	}

	/* ================================================================ starfield */

	const Stars = (() => {
		const canvas = document.getElementById("stars");
		const c = canvas.getContext("2d");
		let W = 0, H = 0, dpr = 1, mode = "drift", warpUntil = 0;
		const rnd = Math.random;

		const spawn = (s, far) => {
			s.x = rnd() * 2 - 1;
			s.y = rnd() * 2 - 1;
			s.z = far ? 1 : 0.05 + rnd() * 0.95;
			s.pz = s.z;
			s.bit = rnd() < 0.12 ? (rnd() < 0.5 ? "0" : "1") : null;
			s.sx = rnd();
			s.sy = rnd();
			s.sp = 0.4 + rnd() * 0.6;
			return s;
		};
		const stars = Array.from({ length: 420 }, () => spawn({}, false));

		function resize() {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = canvas.width = Math.floor(innerWidth * dpr);
			H = canvas.height = Math.floor(innerHeight * dpr);
			canvas.style.width = innerWidth + "px";
			canvas.style.height = innerHeight + "px";
		}
		addEventListener("resize", resize);
		resize();

		function frame(now) {
			c.clearRect(0, 0, W, H);

			if (mode === "snow") {
				c.fillStyle = "#fff";
				for (const s of stars) {
					s.sy += 0.0009 * s.sp;
					s.sx += Math.sin(now / 1000 * s.sp + s.x * 10) * 0.0003;
					if (s.sy > 1.02) { s.sy = -0.02; s.sx = rnd(); }
					c.globalAlpha = 0.35 + 0.6 * s.sp;
					c.beginPath();
					c.arc(s.sx * W, s.sy * H, (1 + 2.5 * s.sp) * dpr, 0, Math.PI * 2);
					c.fill();
				}
				c.globalAlpha = 1;
				requestAnimationFrame(frame);
				return;
			}

			const cx = W / 2, cy = H / 2, scale = Math.max(W, H) * 0.5;
			const warp = now < warpUntil;
			const speed = warp ? 0.03 : 0.0009;

			for (const s of stars) {
				s.pz = s.z;
				s.z -= speed * s.sp;
				if (s.z <= 0.01) { spawn(s, true); continue; }
				const px = cx + (s.x / s.z) * scale;
				const py = cy + (s.y / s.z) * scale;
				if (px < -50 || px > W + 50 || py < -50 || py > H + 50) { spawn(s, true); continue; }
				const a = Math.min(1, (1 - s.z) * 1.4);

				if (warp) {
					const ox = cx + (s.x / s.pz) * scale, oy = cy + (s.y / s.pz) * scale;
					c.strokeStyle = `rgba(200, 240, 255, ${a})`;
					c.lineWidth = 1.5 * dpr;
					c.beginPath();
					c.moveTo(ox, oy);
					c.lineTo(px, py);
					c.stroke();
				} else if (s.bit) {
					c.fillStyle = `rgba(92, 225, 255, ${a * 0.8})`;
					c.font = `${Math.round((6 + (1 - s.z) * 16) * dpr)}px "Space Mono", monospace`;
					c.fillText(s.bit, px, py);
				} else {
					c.fillStyle = `rgba(255, 255, 255, ${a})`;
					const r = (0.4 + (1 - s.z) * 1.6) * dpr;
					c.fillRect(px - r / 2, py - r / 2, r, r);
				}
			}
			requestAnimationFrame(frame);
		}
		requestAnimationFrame(frame);

		return {
			setMode(m) { mode = m || "drift"; },
			warp(ms) { warpUntil = performance.now() + ms; },
		};
	})();

	/* ================================================================ pixel Christmas tree */

	const TREE = [
		".......y........",
		"......yyy.......",
		".......y........",
		".......g........",
		"......ggg.......",
		".....ggrgg......",
		"....gggggGg.....",
		"......ggg.......",
		".....ggggg......",
		"....rgggGgg.....", // row 9, col 4 = the red ornament highlighted on the slide
		"...gggggrggg....",
		"..ggGgggggrgg...",
		".gggrgggggGggg..",
		"......bbb.......",
		"......bbb.......",
		"................",
	];
	const PALETTE = {
		y: "rgb(255, 214, 60)",
		g: "rgb(34, 150, 60)",
		G: "rgb(20, 100, 45)",
		r: "rgb(220, 40, 50)",
		b: "rgb(120, 72, 40)",
	};

	function drawTree(canvas) {
		const c = canvas.getContext("2d");
		c.clearRect(0, 0, 16, 16);
		TREE.forEach((row, y) => {
			[...row].forEach((ch, x) => {
				if (PALETTE[ch]) {
					c.fillStyle = PALETTE[ch];
					c.fillRect(x, y, 1, 1);
				}
			});
		});
	}

	/* ================================================================ scenes */

	const scenes = {};

	scenes.title = {
		step(slide, n, ctx, initial) {
			if (n >= 1 && !initial) Stars.warp(1400);
		},
	};

	/* ---------- one bit */
	scenes.bit = {
		step(slide, n) {
			const on = n >= 1;
			$(".bulb", slide).classList.toggle("on", on);
			$(".bit-digit", slide).textContent = on ? "1" : "0";
		},
	};

	/* ---------- 8 bits counting 0 → 255 */
	scenes.byte = {
		enter(slide) {
			const row = $(".byte-row", slide);
			if (!row.children.length) {
				for (let i = 0; i < 8; i++) {
					row.insertAdjacentHTML("beforeend", '<div class="cell"><div class="bulb"></div><div class="d">0</div></div>');
				}
			}
		},
		show(slide, v) {
			$$(".cell", slide).forEach((cell, i) => {
				const on = (v >> (7 - i)) & 1;
				cell.firstChild.classList.toggle("on", !!on);
				cell.lastChild.textContent = on;
			});
			$(".byte-decimal", slide).textContent = v;
		},
		step(slide, n, ctx, initial) {
			const cap = $(".byte-caption", slide);
			if (n === 0) {
				ctx.cancelAnimation();
				this.show(slide, 0);
				cap.classList.remove("show");
				return;
			}
			if (initial) {
				this.show(slide, 255);
				cap.classList.add("show");
				return;
			}
			// accelerate: slow at first so people can follow 1, 2, 3..., then fast
			ctx.animate(12000, (p) => this.show(slide, Math.floor(255 * p * p)), () => cap.classList.add("show"));
		},
	};

	/* ---------- a tiny 5x5 picture, shared by the image and image-file slides */
	const TREE5 = (() => {
		const P = { N: [16, 24, 64], Y: [255, 200, 40], G: [30, 140, 60], R: [220, 40, 50], B: [120, 70, 30] };
		const rows = ["NNYNN", "NNGNN", "NGRGN", "GGGRG", "NNBNN"];
		return { w: 5, h: 5, px: rows.join("").split("").map((k) => P[k]) };
	})();
	const rgbCss = (p) => `rgb(${p.join(", ")})`;
	const isLight = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b > 140;

	/* ---------- an image: colours side by side, row by row */
	scenes.image = {
		enter(slide) {
			const grid = $(".img-grid", slide);
			if (!grid.children.length) {
				TREE5.px.forEach((p) => {
					grid.insertAdjacentHTML("beforeend",
						`<div class="ic ${isLight(p) ? "ink-dark" : "ink-light"}" style="--c: ${rgbCss(p)}">${p.map((v) => `<span>${v}</span>`).join("")}</div>`);
				});
			}
		},
		step(slide, n, ctx, initial) {
			const grid = $(".img-grid", slide);
			const cells = $$(".ic", grid);
			(this.timers || []).forEach((t) => ctx.clear(t));
			this.timers = [];
			grid.classList.toggle("packed", n >= 2);
			if (n === 0) return cells.forEach((c, i) => c.classList.toggle("on", i === 0));
			if (n >= 2 || initial) return cells.forEach((c) => c.classList.add("on"));
			// click 1: fill the rest one by one, in reading order
			cells.forEach((c, i) => {
				if (i === 0) return;
				c.classList.remove("on");
				this.timers.push(ctx.timeout(() => c.classList.add("on"), i * 110));
			});
		},
	};

	/* ---------- an image file: header (width, height) then the colours */
	scenes.imgfile = {
		enter(slide) {
			const bytes = $(".file-bytes", slide);
			if (!bytes.children.length) {
				const hdr = `<span class="fb hdr" data-label="largeur">${TREE5.w}</span> <span class="fb hdr" data-label="hauteur">${TREE5.h}</span>`;
				const trips = TREE5.px.map((p) =>
					`<span class="ftrip" style="--c: ${rgbCss(p)}"><i class="sw"></i>${p.map((v) => `<span class="fb">${v}</span>`).join(" ")}</span>`);
				bytes.innerHTML = [hdr, ...trips].join(" ");
				const img = $(".file-img", slide);
				img.innerHTML = TREE5.px.map((p) => `<div class="fi" style="--c: ${rgbCss(p)}"></div>`).join("");
			}
		},
		step(slide, n, ctx, initial) {
			const trips = $$(".ftrip", slide);
			const cells = $$(".fi", slide);
			const prev = initial ? null : this.prevN;
			this.prevN = n;
			(this.timers || []).forEach((t) => ctx.clear(t));
			this.timers = [];
			slide.classList.toggle("s1", n >= 1);
			slide.classList.toggle("s2", n >= 2);
			slide.classList.toggle("s4", n >= 4);
			// click 4: show every byte in binary
			$$(".fb", slide).forEach((el) => {
				el.dataset.dec ??= el.textContent;
				el.textContent = n >= 4 ? Number(el.dataset.dec).toString(2).padStart(8, "0") : el.dataset.dec;
			});
			trips.forEach((t) => t.classList.remove("cur"));
			if (n < 3) return cells.forEach((c) => c.classList.remove("on"));
			if (n > 3 || prev !== 2) return cells.forEach((c) => c.classList.add("on"));
			// click 3: read the colours in order and place them on the grid
			cells.forEach((c, i) => {
				c.classList.remove("on");
				this.timers.push(ctx.timeout(() => {
					trips.forEach((t) => t.classList.remove("cur"));
					trips[i].classList.add("cur");
					c.classList.add("on");
					if (i === cells.length - 1) this.timers.push(ctx.timeout(() => trips[i].classList.remove("cur"), 400));
				}, i * 180));
			});
		},
	};

	/* ---------- compression: a winter sky, shared by the sky / runs / runsall slides */
	const SKY = (() => {
		const P = {
			S: [135, 206, 235], Y: [255, 214, 64], W: [255, 255, 255],
			G: [34, 139, 34], T: [110, 70, 40], N: [236, 242, 248],
		};
		const rows = [
			"SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS",
			"SSSSSSSSSSSSSSSSSSSSSSSSSYYSSSSS",
			"SSSSSSSSSSSSSSSSSSSSSSSSYYYYSSSS",
			"SSSSSWWWSSSSSSSSSSSSSSSSYYYYSSSS",
			"SSSWWWWWWWSSSSSSSSSSSSSSSYYSSSSS",
			"SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS",
			"SSSSSSSSSSSSSSSGSSSSSSSSSSSSSSSS",
			"SSSSSSSSSSSSSSGGGSSSSSSSSSSSSSSS",
			"SSSSSSSSSSSSSGGGGGSSSSSWWWWSSSSS",
			"SSSSSSSSSSSSSSGGGSSSSSWWWWWWSSSS",
			"SSSSSSSSSSSSSGGGGGSSSSSSSSSSSSSS",
			"SSSSSSSSSSSSGGGGGGGSSSSSSSSSSSSS",
			"NNNNNNNNNNNNNNNTNNNNNNNNNNNNNNNN",
			"NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN",
			"NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN",
			"NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN",
			"NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN",
			"NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN",
		];
		const keys = rows.join("").split("");
		// run-length: [count, colour key]; a count is 1 byte, so at most 255
		const runs = [];
		keys.forEach((k, i) => {
			const last = runs[runs.length - 1];
			if (last && last.k === k && last.n < 255) last.n++;
			else runs.push({ k, n: 1, start: i });
		});
		return { w: 32, h: 18, P, keys, px: keys.map((k) => P[k]), runs };
	})();

	/* ---------- compression: zoom into the sky */
	scenes.sky = {
		ZOOM: 6,
		AT: [375, 45], // px in the grid to zoom on: rows 0-2, cols 10-15, all sky
		enter(slide) {
			const grid = $(".sky-grid", slide);
			if (!grid.children.length) {
				grid.innerHTML = SKY.px.map((p) =>
					`<div class="sp ${isLight(p) ? "ink-dark" : "ink-light"}" style="--c: ${rgbCss(p)}">${p.map((v) => `<span>${v}</span>`).join("")}</div>`).join("");
			}
		},
		step(slide, n) {
			const zoom = n >= 1;
			slide.classList.toggle("zoomed", zoom);
			const [x, y] = this.AT;
			$(".sky-grid", slide).style.transform = zoom ? `scale(${this.ZOOM}) translate(${480 - x}px, ${270 - y}px)` : "";
		},
	};

	/* ---------- compression: one row of sky, 32 x the same colour */
	scenes.runs = {
		enter(slide) {
			const strip = $(".run-strip", slide);
			if (!strip.children.length) {
				const row = SKY.px.slice(0, SKY.w);
				strip.innerHTML = row.map((p) => `<div class="rs" style="--c: ${rgbCss(p)}"></div>`).join("");
				$(".run-bytes", slide).innerHTML = row.map((p, i) => `<span class="rt" style="--i: ${i}">${p.join(" ")}&nbsp;</span>`).join("");
			}
		},
		step(slide, n, ctx, initial) {
			const count = $(".run-count", slide);
			ctx.cancelAnimation();
			slide.classList.toggle("packed", n >= 1);
			if (n < 1) return void (count.textContent = "1 ×");
			if (initial) return void (count.textContent = `${SKY.w} ×`);
			ctx.animate(1500, (p) => (count.textContent = `${1 + Math.round((SKY.w - 1) * p)} ×`));
		},
	};

	/* ---------- compression: the whole picture as runs */
	scenes.runsall = {
		enter(slide) {
			const img = $(".ra-img", slide);
			if (!img.children.length) {
				img.innerHTML = SKY.px.map((p) => `<div style="--c: ${rgbCss(p)}"></div>`).join("");
				$(".ra-runs", slide).innerHTML = SKY.runs
					.map((r) => `<span class="rc" style="--c: ${rgbCss(SKY.P[r.k])}"><b>${r.n}</b><i></i></span>`).join("");
				$(".rs-before", slide).textContent = `${fmt(SKY.keys.length * 3)} bytes`;
				$(".rs-after", slide).innerHTML = ` → <span class="accent">${fmt(SKY.runs.length * 4)} bytes</span>`;
				// hover a run: light up its pixels in the image
				const runs = $(".ra-runs", slide);
				const pixels = $$(".ra-img div", slide);
				const hover = (e, on) => {
					const chip = e.target.closest(".rc.on");
					if (!chip) return;
					const r = SKY.runs[[...runs.children].indexOf(chip)];
					for (let i = r.start; i < r.start + r.n; i++) pixels[i].classList.toggle("hot", on);
				};
				runs.addEventListener("mouseover", (e) => hover(e, true));
				runs.addEventListener("mouseout", (e) => hover(e, false));
			}
		},
		step(slide, n, ctx, initial) {
			const chips = $$(".rc", slide);
			const pixels = $$(".ra-img div", slide);
			(this.timers || []).forEach((t) => ctx.clear(t));
			this.timers = [];
			pixels.forEach((p) => p.classList.remove("hot"));
			if (n < 1) {
				slide.classList.remove("packed");
				return chips.forEach((c) => c.classList.remove("on"));
			}
			if (initial) {
				slide.classList.add("packed");
				return chips.forEach((c) => c.classList.add("on"));
			}
			// click: build the runs one by one, lighting up their pixels
			const light = (r, on) => {
				for (let i = r.start; i < r.start + r.n; i++) pixels[i].classList.toggle("hot", on);
			};
			SKY.runs.forEach((r, i) => {
				this.timers.push(ctx.timeout(() => {
					if (i > 0) light(SKY.runs[i - 1], false);
					light(r, true);
					chips[i].classList.add("on");
					if (i === SKY.runs.length - 1) {
						this.timers.push(ctx.timeout(() => {
							light(r, false);
							slide.classList.add("packed");
						}, 400));
					}
				}, i * 220));
			});
		},
	};

	/* ---------- hard drive: magnets read (and written) by the head */
	scenes.hdd = {
		N: 12, // magnets in the strip
		W: 56, // px per magnet, gap included
		HEAD: 280, // head position = middle of the 560px track
		SPEED: 90, // px per second
		PATTERN: "01001100",
		setBit(m, b) {
			m.bit = b;
			m.el.classList.toggle("zero", !b);
			$(".hdd-bit", m.el).textContent = b;
		},
		enter(slide, ctx) {
			const track = $(".hdd-track", slide);
			if (!track.children.length) {
				for (let k = 0; k < this.N; k++) {
					track.insertAdjacentHTML("beforeend",
						'<div class="hdd-mw"><div class="hdd-mag"><span class="n">N</span><span class="s">S</span></div><div class="hdd-bit mono"></div></div>');
				}
			}
			const rand = () => (Math.random() < 0.5 ? 1 : 0);
			const mags = $$(".hdd-mw", track).map((el) => ({ el, prevC: null }));
			mags.forEach((m) => this.setBit(m, rand()));
			const read = $(".hdd-read", slide);
			read.textContent = "";
			let bits = "";
			const span = this.N * this.W;
			let s = 0;
			let last = null;
			ctx.loop((now) => {
				if (last !== null) s += ((now - last) / 1000) * this.SPEED;
				last = now;
				mags.forEach((m, k) => {
					const x = (((k * this.W - s) % span) + span) % span - this.W;
					const c = x + 24;
					if (m.prevC !== null && c > m.prevC) {
						// wrapped around to the right, off-screen: new data
						this.setBit(m, rand());
					} else if (m.prevC !== null && m.prevC > this.HEAD && c <= this.HEAD) {
						// passing under the head
						if (slide.classList.contains("writing")) {
							const b = Number(this.PATTERN[this.wi++ % this.PATTERN.length]);
							if (b !== m.bit) {
								m.el.classList.remove("flip");
								void m.el.offsetWidth; // restart the flip animation
								m.el.classList.add("flip");
								m.bit = b;
								ctx.timeout(() => this.setBit(m, b), 175);
							}
						}
						bits = (bits + m.bit).slice(-16);
						read.textContent = bits.length > 8 ? `${bits.slice(0, -8)} ${bits.slice(-8)}` : bits;
					}
					m.prevC = c;
					m.el.style.transform = `translateX(${x}px)`;
				});
			});
		},
		step(slide, n) {
			const writing = n >= 2;
			if (writing && !slide.classList.contains("writing")) this.wi = 0;
			slide.classList.toggle("writing", writing);
		},
	};

	/* ---------- a letter: highlight L in the ASCII table */
	scenes.ascii = {
		step(slide, n) {
			slide.classList.toggle("lit", n >= 1);
		},
	};

	/* ---------- a colour: 3 bytes = red, green, blue */
	scenes.colour = {
		// red, green, blue, yellow, pink, white, black
		SEQ: [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255], [255, 255, 255], [0, 0, 0]],
		set(slide, rgb) {
			const rows = $$(".ch", slide);
			this.cur = rgb.map((v) => Math.round(v));
			this.cur.forEach((v, i) => {
				$(".ch-bin", rows[i]).textContent = v.toString(2).padStart(8, "0");
				$(".ch-val", rows[i]).textContent = v;
				$(".ch-fill", rows[i]).style.width = `${(100 * v) / 255}%`;
			});
			$(".mix-swatch", slide).style.background = `rgb(${this.cur.join(", ")})`;
		},
		enter(slide, ctx) {
			let i = 0;
			this.set(slide, this.SEQ[0]);
			ctx.interval(() => {
				i = (i + 1) % this.SEQ.length;
				const from = this.cur.slice();
				const to = this.SEQ[i];
				ctx.animate(600, (p) => {
					const e = ease(p);
					this.set(slide, from.map((f, k) => f + (to[k] - f) * e));
				});
			}, 1800);
		},
	};

	/* ---------- overflow intro: a glass filling with bits until it spills */
	scenes.overflow = {
		enter(slide, ctx) {
			const canvas = $(".overflow-canvas", slide);
			const c = canvas.getContext("2d");
			const W = 700, H = 620;
			const TOP = 170, BOT = 560, TL = 225, TR = 475, BL = 265, BR = 435; // glass corners
			const bit = () => (Math.random() < 0.5 ? "0" : "1");
			// digits that make up the "liquid", revealed as the level rises
			const cells = [];
			for (let y = BOT - 14; y > TOP; y -= 22) {
				for (let x = TL + 8; x < TR; x += 16) cells.push({ x, y, ch: bit() });
			}
			const glass = () => {
				c.beginPath();
				c.moveTo(TL, TOP);
				c.lineTo(BL, BOT);
				c.lineTo(BR, BOT);
				c.lineTo(TR, TOP);
			};
			let level = BOT;
			let last = null;
			const drops = [];
			c.textAlign = "center";
			c.textBaseline = "middle";

			ctx.loop((now) => {
				const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
				last = now;
				const full = level <= TOP + 2;

				// a stream pouring in from the top
				drops.push({ x: W / 2 + (Math.random() - 0.5) * 14, y: -10, vx: 0, vy: 220 + Math.random() * 80, ch: bit(), pour: true });
				// once full: bits spill over both sides of the rim
				if (full) {
					for (const side of [-1, 1]) {
						drops.push({
							x: side < 0 ? TL - 4 : TR + 4, y: TOP - 6,
							vx: side * (50 + Math.random() * 90), vy: -40 + Math.random() * 60,
							ch: bit(), pour: false,
						});
					}
				}
				for (let i = drops.length - 1; i >= 0; i--) {
					const d = drops[i];
					d.vy += 900 * dt;
					d.x += d.vx * dt;
					d.y += d.vy * dt;
					if (d.pour && d.y >= level) {
						drops.splice(i, 1);
						if (!full) level = Math.max(TOP, level - 1.4);
					} else if (d.y > H + 20) {
						drops.splice(i, 1);
					}
				}
				for (let k = 0; k < 4; k++) {
					const cell = cells[Math.floor(Math.random() * cells.length)];
					cell.ch = bit();
				}

				c.clearRect(0, 0, W, H);
				// liquid of bits, clipped to the inside of the glass
				c.save();
				glass();
				c.closePath();
				c.clip();
				c.fillStyle = "rgba(92, 225, 255, 0.16)";
				c.fillRect(0, level, W, H - level);
				c.fillStyle = "#5ce1ff";
				c.font = "700 18px 'Space Mono', monospace";
				for (const cell of cells) if (cell.y >= level + 6) c.fillText(cell.ch, cell.x, cell.y);
				c.fillRect(0, level, W, 3);
				c.restore();
				// falling bits
				c.fillStyle = "#5ce1ff";
				c.font = "700 20px 'Space Mono', monospace";
				for (const d of drops) c.fillText(d.ch, d.x, d.y);
				// the glass
				c.strokeStyle = "#f4f1ea";
				c.lineWidth = 6;
				c.lineJoin = "round";
				c.lineCap = "round";
				glass();
				c.stroke();
			});
		},
	};

	/* ---------- time: a counter of seconds since 1970 */
	scenes.time = {
		dateFmt: new Intl.DateTimeFormat("fr-CA", {
			year: "numeric", month: "long", day: "numeric",
			hour: "2-digit", minute: "2-digit", second: "2-digit",
		}),
		enter(slide, ctx) {
			const box = $(".bits32", slide);
			if (!box.children.length) {
				for (let b = 0; b < 4; b++) {
					box.insertAdjacentHTML("beforeend", `<div class="byte">${'<span class="b"></span>'.repeat(8)}</div>`);
				}
			}
			let last = null;
			const tick = () => {
				const now = Math.floor(Date.now() / 1000);
				if (now === last) return;
				const bits = (now >>> 0).toString(2).padStart(32, "0");
				$$(".b", box).forEach((el, i) => {
					el.textContent = bits[i];
					el.classList.toggle("one", bits[i] === "1");
				});
				$(".clock", slide).textContent = this.dateFmt.format(new Date(now * 1000));
				$(".unix-val", slide).textContent = fmt(now);
				if (last !== null) {
					const p = $(".plus1", slide);
					p.classList.remove("go");
					void p.offsetWidth; // restart the CSS animation
					p.classList.add("go");
				}
				last = now;
			};
			tick();
			ctx.interval(tick, 100);
		},
	};

	/* ---------- pixel tree */
	scenes.pixels = {
		enter(slide) {
			drawTree($("canvas.tree", slide));
		},
	};

	/* ---------- odometer 999 997 → 999 999 → 000 000 */
	scenes.odometer = {
		DIGIT_H: 180,
		START: 999983,
		digitsOf: (v) => String(v).padStart(6, "0").split("").map(Number),
		enter(slide) {
			const odo = $(".odometer", slide);
			if (!odo.children.length) {
				for (let i = 0; i < 6; i++) {
					const strip = [...Array(11)].map((_, k) => `<span>${k % 10}</span>`).join("");
					odo.insertAdjacentHTML("beforeend", `<div class="digit"><div class="strip">${strip}</div></div>`);
				}
			}
		},
		// ms: transition length; omit to use the CSS one (slow roll-over)
		set(slide, digits, instant, ms) {
			$$(".strip", slide).forEach((strip, i) => {
				strip.style.transition = instant ? "none" : ms ? `transform ${ms}ms cubic-bezier(0.5, 0, 0.3, 1)` : "";
				strip.style.transform = `translateY(${-digits[i] * this.DIGIT_H}px)`;
			});
		},
		// count up one by one from START to 999999, carrying like a real odometer
		count(slide, ctx) {
			let v = this.START;
			this.set(slide, this.digitsOf(v), true);
			this.timer = ctx.interval(() => {
				const prev = this.digitsOf(v);
				const next = this.digitsOf(++v);
				// a 9 -> 0 rolls forward onto the trailing "0" (index 10), then snaps back to the real 0
				const carry = next.map((d, i) => d === 0 && prev[i] === 9);
				this.set(slide, next.map((d, i) => (carry[i] ? 10 : d)), false, 700);
				if (carry.some(Boolean)) ctx.timeout(() => this.set(slide, next, true), 750);
				if (v >= 999999) ctx.clear(this.timer);
			}, 1500);
		},
		step(slide, n, ctx, initial) {
			const odo = $(".odometer", slide);
			if (this.timer) ctx.clear(this.timer);
			if (n >= 1) {
				if (initial) this.set(slide, [9, 9, 9, 9, 9, 9], true);
				// index 10 is the trailing "0" under the "9": rolls forward instead of backward
				ctx.timeout(() => {
					this.set(slide, [10, 10, 10, 10, 10, 10]);
					odo.classList.add("wrapped");
				}, initial ? 50 : 0);
				return;
			}
			odo.classList.remove("wrapped");
			if (initial) this.count(slide, ctx);
			else this.set(slide, [9, 9, 9, 9, 9, 9], true);
		},
	};

	/* ---------- Gangnam Style view counter */
	scenes.gangnam = {
		MAX: 2147483647,
		step(slide, n, ctx, initial) {
			const el = $(".views", slide);
			if (this.timer) ctx.clear(this.timer);
			if (n >= 1) {
				el.textContent = fmt(this.MAX);
				ctx.timeout(() => {
					el.textContent = fmt(-this.MAX - 1);
					el.classList.add("overflow");
					slide.classList.add("overflowed");
				}, initial ? 0 : 250);
				return;
			}
			el.classList.remove("overflow");
			slide.classList.remove("overflowed");
			if (!initial) {
				el.textContent = fmt(this.MAX);
				return;
			}
			let v = this.MAX - 47;
			el.textContent = fmt(v);
			this.timer = ctx.interval(() => {
				v++;
				el.textContent = fmt(v);
				if (v >= this.MAX) ctx.clear(this.timer);
			}, 70);
		},
	};

	/* ---------- Y2K: "19" fades away, only "99" is stored */
	scenes.y2k = {
		step(slide, n) {
			slide.classList.toggle("cut", n >= 1);
		},
	};

	/* ---------- 2038: live 32-bit clock */
	scenes.y2038 = {
		MAX: 2147483647,
		dateFmt: new Intl.DateTimeFormat("fr-CA", {
			year: "numeric", month: "long", day: "numeric",
			hour: "2-digit", minute: "2-digit", second: "2-digit",
			timeZone: "UTC",
		}),
		enter(slide) {
			const box = $(".bits32", slide);
			if (!box.children.length) {
				for (let b = 0; b < 4; b++) {
					box.insertAdjacentHTML("beforeend", `<div class="byte">${'<span class="b"></span>'.repeat(8)}</div>`);
				}
				$$(".b", box)[0].classList.add("sign");
			}
		},
		show(slide, t) {
			const bits = (t >>> 0).toString(2).padStart(32, "0");
			$$(".b", slide).forEach((el, i) => {
				el.textContent = bits[i];
				el.classList.toggle("one", bits[i] === "1");
			});
			$(".date-now", slide).textContent = this.dateFmt.format(new Date(t * 1000));
		},
		step(slide, n, ctx, initial) {
			const date = $(".date-now", slide);
			const cd = $(".countdown", slide);
			if (this.timer) ctx.clear(this.timer);
			date.classList.remove("past");

			if (n === 0) {
				const live = () => {
					const now = Math.floor(Date.now() / 1000);
					this.show(slide, now);
					const left = this.MAX - now;
					const years = (left / 31557600).toFixed(1).replace(".", ",");
					cd.textContent = `Encore ${fmt(left)} secondes (≈ ${years} ans)`;
				};
				live();
				this.timer = ctx.interval(live, 250);
				return;
			}

			const wrap = () => {
				this.show(slide, -this.MAX - 1);
				date.classList.add("past");
				cd.textContent = "Bienvenue en 1901.";
			};
			if (initial) return wrap();

			let t = this.MAX - 5;
			this.show(slide, t);
			cd.textContent = "";
			this.timer = ctx.interval(() => {
				t++;
				if (t > this.MAX) {
					ctx.clear(this.timer);
					wrap();
				} else {
					this.show(slide, t);
				}
			}, 800);
		},
	};

	/* ---------- Ariane 5: T+ 37 s, boom */
	scenes.ariane = {
		step(slide, n, ctx, initial) {
			const stage = $(".ariane-stage", slide);
			const tp = $(".tplus", slide);
			const label = (s) => `T+ 00:${String(s).padStart(2, "0")}`;
			ctx.cancelAnimation();
			if (n === 0) {
				stage.classList.remove("exploded");
				tp.textContent = label(0);
				return;
			}
			if (initial) {
				tp.textContent = label(37);
				stage.classList.add("exploded");
				return;
			}
			if (stage.classList.contains("exploded")) return;
			ctx.animate(4000, (p) => { tp.textContent = label(Math.floor(37 * p)); }, () => stage.classList.add("exploded"));
		},
	};

	/* ---------- live JPEG "deep fry" */
	scenes.deepfry = {
		LEVELS: [
			{ q: 0.92, passes: 1, label: "92 %" },
			{ q: 0.4, passes: 1, label: "40 %" },
			{ q: 0.12, passes: 2, label: "12 %" },
			{ q: 0.04, passes: 4, label: "4 %" },
			{ q: 0.02, passes: 10, label: "2 %", fry: true },
		],
		loadImage(src) {
			return new Promise((resolve) => {
				const img = new Image();
				img.onload = () => resolve(img);
				img.src = src;
			});
		},
		async render(slide, n, ctx) {
			const token = (this.token = {});
			const level = this.LEVELS[Math.min(n, this.LEVELS.length - 1)];
			const canvas = $("canvas.fry", slide);
			const c = canvas.getContext("2d");
			$(".fry-q", slide).textContent = level.label;

			if (!this.original) this.original = await this.loadImage(window.EARTHRISE_DATA);
			let img = this.original;
			let url = "";
			for (let i = 0; i < level.passes; i++) {
				c.filter = level.fry && i < 3 ? "saturate(1.6) contrast(1.35)" : "none";
				c.drawImage(img, 0, 0, canvas.width, canvas.height);
				url = canvas.toDataURL("image/jpeg", level.q);
				img = await this.loadImage(url);
				if (token !== this.token || !ctx.alive) return;
			}
			c.filter = "none";
			c.drawImage(img, 0, 0, canvas.width, canvas.height);
			const bytes = Math.round(((url.length - url.indexOf(",") - 1) * 3) / 4);
			$(".fry-size", slide).textContent = `${fmt(Math.round(bytes / 1000))} Ko`;
		},
		step(slide, n, ctx) {
			this.render(slide, n, ctx);
		},
	};

	/* ---------- core rope: through = 1, around = 0 */
	scenes.rope = {
		BITS: "01011001",
		enter(slide, ctx) {
			const svg = $(".rope-svg", slide);
			const NS = "http://www.w3.org/2000/svg";
			const cy = 200, rx = 42, ry = 70, under = 330;
			const xs = [...this.BITS].map((_, i) => 150 + i * 130);

			svg.innerHTML = "";
			const el = (tag, attrs) => {
				const e = document.createElementNS(NS, tag);
				for (const k in attrs) e.setAttribute(k, attrs[k]);
				svg.appendChild(e);
				return e;
			};

			xs.forEach((x) => el("ellipse", { class: "ring", cx: x, cy, rx, ry }));

			let d = `M 40 ${cy} L ${xs[0] - 65} ${cy}`;
			[...this.BITS].forEach((bit, i) => {
				const x = xs[i];
				d += bit === "1"
					? ` L ${x + 65} ${cy}`
					: ` C ${x - 40} ${cy} ${x - 55} ${under} ${x} ${under} C ${x + 55} ${under} ${x + 40} ${cy} ${x + 65} ${cy}`;
			});
			d += ` L 1160 ${cy}`;
			const wire = el("path", { class: "wire", d });

			// for the "1"s, redraw the left half of the ring on top so the wire looks like it goes through
			[...this.BITS].forEach((bit, i) => {
				if (bit === "1") el("path", { class: "ring", d: `M ${xs[i]} ${cy - ry} A ${rx} ${ry} 0 0 0 ${xs[i]} ${cy + ry}` });
			});
			const labels = [...this.BITS].map((bit, i) => {
				const t = el("text", { class: "bitlabel", x: xs[i], y: 410 });
				t.textContent = bit;
				return t;
			});

			const len = wire.getTotalLength();
			wire.style.strokeDasharray = len;
			wire.style.strokeDashoffset = len;
			const result = $(".rope-result", slide);
			result.classList.remove("show");

			const DURATION = 4000;
			ctx.timeout(() => {
				wire.style.transition = `stroke-dashoffset ${DURATION}ms linear`;
				wire.style.strokeDashoffset = 0;
			}, 300);
			labels.forEach((t, i) => ctx.timeout(() => t.classList.add("show"), 300 + ((xs[i] + 60) / 1160) * DURATION));
			ctx.timeout(() => result.classList.add("show"), 300 + DURATION + 400);
		},
	};

	/* ---------- Margaret Hamilton: type the Apollo comments */
	scenes.hamilton = {
		step(slide, n, ctx, initial) {
			const lines = $$(".terminal .line", slide);
			if (this.timer) ctx.clear(this.timer);
			if (n === 0) {
				lines.forEach((l) => (l.textContent = ""));
				return;
			}
			if (initial) {
				lines.forEach((l) => (l.textContent = l.dataset.text));
				return;
			}
			let li = 0, ci = 0;
			lines.forEach((l) => (l.textContent = ""));
			this.timer = ctx.interval(() => {
				if (li >= lines.length) return ctx.clear(this.timer);
				const text = lines[li].dataset.text;
				lines[li].textContent = text.slice(0, ++ci);
				if (ci >= text.length) { li++; ci = 0; }
			}, 40);
		},
	};

	/* ---------- floppy stack vs Mount Royal */
	scenes.floppy = {
		enter(slide, ctx) {
			const svg = $(".floppy-svg", slide);
			const PX_PER_M = 1.25, GROUND = 470;
			const MOUNT = 233, CROSS = 31, STACK = 290, FLOPPIES = 87000;
			const peakY = GROUND - MOUNT * PX_PER_M;
			const crossTop = peakY - CROSS * PX_PER_M;

			svg.innerHTML = `
				<defs>
					<pattern id="disks" width="20" height="9" patternUnits="userSpaceOnUse">
						<rect width="20" height="9" fill="#23283d"/>
						<rect y="7" width="20" height="2" fill="#5c8dff"/>
					</pattern>
				</defs>
				<path d="M 40 ${GROUND} C 200 ${GROUND - 40} 300 ${peakY + 4} 410 ${peakY} C 520 ${peakY - 4} 640 ${GROUND - 60} 780 ${GROUND} Z" fill="#1d3b2a"/>
				<line x1="410" y1="${peakY}" x2="410" y2="${crossTop}" stroke="#fff6d8" stroke-width="7"/>
				<line x1="396" y1="${crossTop + 12}" x2="424" y2="${crossTop + 12}" stroke="#fff6d8" stroke-width="7"/>
				<text class="label" x="410" y="${crossTop - 50}" text-anchor="middle">Mont Royal</text>
				<text class="sublabel" x="410" y="${crossTop - 12}" text-anchor="middle">233 m</text>
				<line x1="0" y1="${GROUND}" x2="1200" y2="${GROUND}" stroke="#3a3f58" stroke-width="3"/>
				<line class="peakline" x1="410" y1="${peakY}" x2="1120" y2="${peakY}" stroke="#9aa0b8" stroke-width="2" stroke-dasharray="8 10" opacity="0.6"/>
				<rect class="stack" x="900" width="140" y="${GROUND}" height="0" fill="url(#disks)"/>
				<text class="label stack-label" x="970" y="${GROUND - 50}" text-anchor="middle">0 m</text>
				<text class="sublabel stack-sub" x="970" y="${GROUND - 12}" text-anchor="middle">0 disquettes</text>
			`;
			const stack = $(".stack", svg), lab = $(".stack-label", svg), sub = $(".stack-sub", svg);
			ctx.timeout(() => {
				ctx.animate(4500, (p) => {
					const m = STACK * ease(p);
					const h = m * PX_PER_M;
					stack.setAttribute("y", GROUND - h);
					stack.setAttribute("height", h);
					lab.setAttribute("y", GROUND - h - 50);
					sub.setAttribute("y", GROUND - h - 12);
					lab.textContent = `${Math.round(m)} m`;
					sub.textContent = `${fmt(Math.round((FLOPPIES * m) / STACK))} disquettes`;
				});
			}, 500);
		},
	};

	/* ---------- bits crawling one by one along a cable (quadratic curve P0 -> C -> P1) */
	function trickleBits(g, ctx, P0, C, P1) {
		g.innerHTML = "";
		const at = (t) => [0, 1].map((k) => (1 - t) * (1 - t) * P0[k] + 2 * (1 - t) * t * C[k] + t * t * P1[k]);
		const bits = [];
		let last = null, nextBit = 0;
		ctx.loop((now) => {
			const dt = last === null ? 0 : (now - last) / 1000;
			last = now;
			if (now >= nextBit) {
				const el = document.createElementNS("http://www.w3.org/2000/svg", "text");
				el.textContent = Math.random() < 0.5 ? "0" : "1";
				g.appendChild(el);
				bits.push({ el, t: 0 });
				nextBit = now + 450 + Math.random() * 300;
			}
			for (let i = bits.length - 1; i >= 0; i--) {
				const b = bits[i];
				b.t += dt / 9; // 9 s to cross
				if (b.t >= 1) {
					b.el.remove();
					bits.splice(i, 1);
					continue;
				}
				const [x, y] = at(b.t);
				b.el.setAttribute("x", x.toFixed(1));
				b.el.setAttribute("y", (y - 10).toFixed(1));
			}
		});
	}

	/* ---------- sending bytes: a 4 GB upload that takes 2 days, in real time */
	scenes.wire = {
		TOTAL: 2 * 86400, // seconds for the whole file
		remaining(s) {
			s = Math.max(0, Math.ceil(s));
			const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600);
			const m = Math.floor((s % 3600) / 60), sec = s % 60;
			return `${d} j ${h} h ${m} min ${sec} s`;
		},
		enter(slide, ctx) {
			const meta = $(".send-meta", slide);
			const fill = $(".send-fill", slide);
			trickleBits($(".wire-bits", slide), ctx, [130, 62], [500, 132], [870, 62]);
			let start = null;
			ctx.loop((now) => {
				if (start === null) start = now;
				const elapsed = (now - start) / 1000;
				const pct = (100 * elapsed) / this.TOTAL;
				fill.style.width = `${pct}%`;
				meta.textContent = `${pct.toFixed(3).replace(".", ",")} % · Temps restant : ${this.remaining(this.TOTAL - elapsed)}`;
			});
		},
	};

	/* ---------- pigeon: the whole 4 GB flies over the cable in one go */
	scenes.pigeon = {
		FLIGHT: 5000, // ms
		FROM: [75, 158], // sitting on the left computer
		TO: [925, 158], // landing on the right one
		enter(slide, ctx) {
			const bird = $(".pigeon", slide);
			const wing = $(".pigeon-wing", slide);
			const result = $(".race-time", slide);
			trickleBits($(".wire-bits", slide), ctx, [130, 222], [500, 292], [870, 222]);
			const place = (p, now) => {
				const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
				const x = this.FROM[0] + (this.TO[0] - this.FROM[0]) * e;
				const y = this.FROM[1] - Math.sin(Math.PI * p) * 120 + (this.flyStart !== null ? Math.sin(now / 90) * 3 : 0);
				bird.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
			};
			ctx.loop((now) => {
				if (this.flyStart !== null) {
					const p = Math.min(1, (now - this.flyStart) / this.FLIGHT);
					place(p, now);
					wing.setAttribute("transform", `rotate(${(Math.sin(now / 45) * 35 - 5).toFixed(1)} -4 -6)`);
					if (p >= 1) {
						this.flyStart = null;
						this.p = 1;
						result.classList.add("show");
					}
				} else {
					place(this.p, now);
					wing.setAttribute("transform", "rotate(-40 -4 -6)"); // folded along the body
				}
			});
		},
		step(slide, n, ctx, initial) {
			const result = $(".race-time", slide);
			result.classList.remove("show");
			this.flyStart = null;
			if (n === 0) return void (this.p = 0);
			if (initial) {
				this.p = 1;
				return result.classList.add("show");
			}
			this.p = 0;
			this.flyStart = performance.now();
		},
	};

	/* ---------- Noël */
	scenes.noel = {
		enter(slide) {
			drawTree($("canvas.tree", slide));
		},
	};

	/* ================================================================ wiring */

	let current = null;
	const visibleSteps = (slide) => slide.querySelectorAll(".fragment.visible").length;

	function activate(slide) {
		if (current) {
			current.ctx.dispose();
			current.scene?.leave?.(current.slide);
		}
		const scene = scenes[slide.dataset.scene];
		const ctx = makeCtx();
		current = { slide, scene, ctx };
		Stars.setMode(slide.dataset.stars);
		document.getElementById("credit").textContent = slide.dataset.credit || "";
		scene?.enter?.(slide, ctx);
		scene?.step?.(slide, visibleSteps(slide), ctx, true);
		// Scenes build their content on enter, which changes the slide's height:
		// re-measure so reveal.js centres it vertically again.
		Reveal.layout();
	}

	function onFragment() {
		if (!current) return;
		current.scene?.step?.(current.slide, visibleSteps(current.slide), current.ctx, false);
		Reveal.layout();
	}

	// YouTube refuses to play embeds on a page opened as a local file (no referrer): skip the video there.
	if (location.protocol === "file:") {
		$$("[data-background-iframe]").forEach((s) => s.removeAttribute("data-background-iframe"));
	}

	Reveal.on("ready", (e) => activate(e.currentSlide));
	// Web fonts load after the first layout and change text heights.
	document.fonts?.ready.then(() => Reveal.layout());
	Reveal.on("slidechanged", (e) => activate(e.currentSlide));
	Reveal.on("fragmentshown", onFragment);
	Reveal.on("fragmenthidden", onFragment);

	Reveal.initialize({
		hash: true,
		width: 1280,
		height: 720,
		margin: 0.04,
		controls: false,
		progress: true,
		center: true,
		transition: "none",
		backgroundTransition: "fade",
		plugins: [RevealNotes],
	});
})();
