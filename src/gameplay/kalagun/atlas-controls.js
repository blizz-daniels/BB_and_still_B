// Appended to the local atlas in an isolated iframe. No external content or save access.
(() => {
  const { player, other, bus, heading, active, errand, task, itinerary, max } = session;
  const queue = itinerary.slice(),
    originalDraw = draw,
    originalLegend = legend;
  const current = active === "charles" ? "Charles" : "Reggie";
  const send = (cancel = false) => parent.postMessage({ type: "kalagun-route", cancel, points: queue }, "*");
  const css = document.createElement("style");
  css.textContent = `
#download,#card,#details,#legend{display:none!important}
header{padding:10px 20px}header svg{width:36px}#back{background:#225048}
#trip{padding:17px 20px;background:#114943;color:#fdf8e7}
#trip small{color:#f9ce7c}#tripTop{display:flex;justify-content:space-between;align-items:center}
#tripTop b{font-size:13px;font-variant-numeric:tabular-nums}
#stopList{display:flex;flex-direction:column;margin:10px 0;gap:5px;max-height:26vh;overflow:auto}
#stopList>div{display:flex;align-items:center;gap:10px;background:#0b3937;border-radius:6px;padding:2px 6px 2px 10px}
#stopList span{border-radius:50%;color:#153e37;background:#ffce79;font-size:11px;height:19px;width:19px;font-weight:bold;text-align:center;line-height:19px}
#stopList button{color:ivory;font-weight:540;text-align:left;flex:1;padding:6px 0}
#stopList button+button{flex:0;font-size:18px;padding:0 6px}
#stopList p{margin:2px 0;font-size:13px;line-height:1.5;color:#d4e6d6}
#actionrow{display:flex;gap:8px;align-items:center}
#actionrow button{padding:10px 12px}
#go{background:#ffcb71;color:#173634;flex:1}
#clear{border:1px solid #91ada471}#clear:hover{background:#ffffff22}
#head{padding:13px 19px}#find{margin-top:9px;padding:9px 12px}
#tripFooter{padding:12px 16px;border-top:1px solid #ced4bf;font-size:11px;background:#eae8d7;line-height:1.8}
#tripFooter span{display:inline-block;height:9px;width:9px;border-radius:50%;margin:0 4px 0 9px}
#tripFooter strong{display:block;color:#44584c;text-align:center}
#quick{display:none}#tripNotice{position:absolute;z-index:5;bottom:18px;left:50%;transform:translateX(-50%);background:#092b29e8;color:#ffd174;padding:10px 18px;border:1px solid #fcd18540;font-size:13px;border-radius:8px;pointer-events:none}
@media(max-width:760px){header{padding:11px 10px}header svg{display:none}#back{font-size:12px;padding:8px}#quick{position:absolute;z-index:5;display:block;left:12px;bottom:13px;background:#ffca72;color:#123635;padding:12px 15px}#tripNotice{bottom:118px;white-space:nowrap}#trip{padding:12px 15px}#menu{padding:8px 7px}#list{min-height:80px}#directory{overflow:auto}}
@media(max-height:590px){#tripFooter{display:none}#trip{padding:10px 15px}#stopList{max-height:104px}}
`;
  document.head.appendChild(css);
  $("menu").textContent = "Route";
  document
    .querySelector("header")
    .insertAdjacentHTML("beforeend", '<button id="back" aria-label="Close map">Back　×</button>');
  $("directory").insertAdjacentHTML(
    "afterbegin",
    '<div id="trip"><div id="tripTop"><small></small><b></b></div><div id="stopList"></div><div id="actionrow"><button id="clear">Clear</button><button id="go">Start route</button></div></div>',
  );
  $("directory").insertAdjacentHTML(
    "beforeend",
    '<div id="tripFooter"><strong><span style="background:#8cbb23"></span>You　<span style="background:#499bd1"></span>Friend　<span style="background:#e79223"></span>Shuttle</strong>Distances follow straight lines between pins.</div>',
  );
  main.insertAdjacentHTML("beforeend", '<button id="quick"></button><div id="tripNotice" hidden></div>');
  let timeout;
  function message(label) {
    $("tripNotice").textContent = label;
    $("tripNotice").hidden = false;
    clearTimeout(timeout);
    timeout = setTimeout(() => ($("tripNotice").hidden = true), 1550);
  }
  function centreAt(q) {
    zoom = flat ? 3.5 : 3;
    panX = panY = 0;
    metric();
    const [x, y] = project(q.x, q.z);
    panX = W / 2 - x;
    panY = L / 2 - y;
    $("directory").classList.remove("show");
    refresh();
  }
  function sync() {
    const dist = queue.reduce((v, q, i) => {
      const prev = queue[i - 1] || player;
      return v + Math.hypot(prev.x - q.x, prev.z - q.z);
    }, 0);
    $("tripTop").firstElementChild.textContent = current + "  /  " + (queue.length ? "My route" : "Active errand");
    $("tripTop").lastElementChild.textContent = queue.length ? Math.round(dist) + " m" : "";
    $("clear").hidden = !queue.length;
    $("go").textContent = queue.length ? "Follow route  →" : "Track current errand";
    $("quick").textContent = queue.length ? "Go · " + queue.length + " pins" : "Plan route";
    const list = $("stopList");
    list.replaceChildren();
    if (!queue.length) {
      const info = document.createElement("p");
      info.textContent =
        (session.done ? "Free roam" : task) + " · Tap a spot or the ground to drop up to " + max + " pins.";
      list.append(info);
    }
    queue.forEach((q, i) => {
      const row = document.createElement("div"),
        n = document.createElement("span"),
        btn = document.createElement("button"),
        remove = document.createElement("button");
      n.textContent = i + 1;
      btn.textContent = q.label;
      btn.onclick = () => centreAt(q);
      remove.setAttribute("aria-label", "Remove " + q.label);
      remove.textContent = "×";
      remove.onclick = () => {
        queue.splice(i, 1);
        sync();
      };
      row.append(n, btn, remove);
      list.append(row);
    });
    list.scrollTop = list.scrollHeight;
    refresh();
  }
  function place(x, z, label) {
    if (x < 138 || x > 400 || z < 267 || z > 510) {
      message("Choose a point inside Kalagun");
      return;
    }
    if (queue.length >= max) {
      message("Remove a pin to add another");
      return;
    }
    const previous = queue.at(-1) || player;
    if (Math.hypot(previous.x - x, previous.z - z) < 2.1) {
      message("Already here · choose another spot");
      return;
    }
    queue.push({ x, z, label });
    sync();
    message(queue.length + "   /   " + label);
    $("directory").classList.remove("show");
  }
  function building(b) {
    const [x, z] = b.front || [b.x, b.z];
    place(x, z, b.name);
  }
  function ground(x, y) {
    if (flat) return [138 + ((x - mx) / u + 722) / 4.21, 267 + ((y - mz) / u + 512) / 4.21];
    const across = (x - mx) / u;
    let a = 0,
      b = 0,
      h = 0;
    for (let k = 0; k < 6; k++) {
      const along = ((y - mz) / u + h * Math.sqrt(2 / 3)) * Math.sqrt(3);
      a = 269 + c * across + s * along;
      b = 388.5 - s * across + c * along;
      h = height(a, b);
    }
    return [a, b];
  }
  main.onpointerup = (e) => {
    if (!fingers.delete(e.pointerId) || drag) return;
    const [x, y] = pos(e);
    const pin = pins.find(([, l, t, r, b]) => x >= l && x <= r && y >= t && y <= b);
    if (pin) return building(pin[0]);
    const [a, b] = ground(x, y);
    const plot = all.find((o) => {
      const t = o.rot * rad,
        i = a - o.x,
        j = b - o.z;
      return Math.abs(i * cos(t) + j * sin(t)) <= o.w / 2 && Math.abs(j * cos(t) - i * sin(t)) <= o.l / 2;
    });
    if (plot) return building(plot);
    // The visible roof is displaced upwards by the projection.
    if (!flat && !walls) {
      const roof = hits
        .slice()
        .reverse()
        .find(([o, l, t, r, d]) => {
          if (x < l || x > r || y < t || y > d) return false;
          const [h, k] = project(o.x, o.z, o.y + o.n * 3.15);
          return Math.abs(x - h) / ((r - l) / 2) + Math.abs(y - k) / Math.max(1, (o.w + o.l) * u * 0.205) < 1.04;
        });
      if (roof) return building(roof[0]);
    }
    place(+a.toFixed(2), +b.toFixed(2), "Pin · " + Math.round(a) + " / " + Math.round(b));
  };
  $("list").addEventListener(
    "click",
    (e) => {
      const item = e.target.closest("[data-code]");
      if (!item) return;
      e.preventDefault();
      e.stopPropagation();
      const b = all.find((q) => q.id === item.dataset.code);
      if (b) building(b);
    },
    true,
  );
  $("back").onclick = () => send(true);
  $("clear").onclick = () => {
    queue.length = 0;
    sync();
  };
  $("go").onclick = () => send();
  $("quick").onclick = () => (queue.length ? send() : $("directory").classList.toggle("show"));
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" || (e.code === "KeyM" && e.target.tagName !== "INPUT")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) send(true);
      }
      if (e.key === "Enter" && e.target === main) send();
    },
    true,
  );
  paintRoute = () => {};
  draw = () => {
    originalDraw();
    plan.querySelectorAll('polyline[points^="244.54,376.69"]').forEach((el) => (el.style.visibility = "hidden"));
    const coords = (q) => project(q.x, q.z),
      path = queue.length ? queue : session.done ? [] : errand;
    if (routes && path.length) {
      const linePoints = [player, ...path].map(coords);
      line(linePoints, "#132d2cc9", 5);
      line(linePoints, gold, 2.7, [7, 4]);
    }
    const [ox, oy] = coords(other),
      [bx, by] = coords(bus),
      [px, py] = coords(player);
    rect(bx - 8, by - 5, 16, 10, 3, "#ffb444", ink);
    const sx = ox - px,
      sy = oy - py,
      d = Math.hypot(sx, sy);
    const offset = d < 22 ? 22 - d : 0;
    const fx = ox + offset * (sx / (d || 1) || -1),
      fy = oy + offset * (sy / (d || 1));
    line(
      [
        [ox, oy],
        [fx, fy],
      ],
      ink,
      1.6,
    );
    dot(fx, fy, 8, "#67c3ff", ink, 1.8);
    text(active === "charles" ? "R" : "C", fx, fy, "bold 10px system-ui", ink, "center");
    const ref = project(player.x - Math.sin(heading), player.z - Math.cos(heading), height(player.x, player.z));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(ref[1] - py, ref[0] - px) + Math.PI / 2);
    dot(0, 0, 11, ink, paper, 1.2);
    shape(
      [
        [0, -9],
        [6, 6],
        [0, 3],
        [-6, 6],
      ],
      "#c7fa7a",
    );
    ctx.restore();
    queue.forEach((q, i) => {
      const [x, y] = coords(q);
      dot(x, y, 3, gold, ink, 1.2);
      line(
        [
          [x, y],
          [x, y - 15],
        ],
        ink,
        2.5,
      );
      dot(x, y - 16, 11, gold, ink, 2.2);
      text(i + 1, x, y - 16, "bold 13px system-ui", ink, "center");
    });
  };
  sync();
  refresh();
})();
