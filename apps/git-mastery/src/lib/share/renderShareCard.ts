import { canvasToBlob, renderCertificate } from "~/lib/certificate";
import { SHARE_COLORS as C } from "~/lib/share/palette";
import {
    branchRole,
    routeMerges,
    trimCardGraph,
    type CardGraph,
    type CardGraphEdge,
    type LaneRole,
} from "~/lib/share/cardGraph";
import { SHARE_FORMAT_SIZE, fillTemplate, type ShareCard, type ShareFormat } from "~/lib/share/shareCard";
import { truncateToWidth } from "~/lib/share/textLayout";
import {
    measurer,
    pill,
    renderPoster,
    type Box,
    type Frame,
    type PosterHero,
    type PosterTheme,
} from "@mastery/ui/share/poster";

/**
 * Git Mastery's share cards. The layout engine lives in `@mastery/ui/share/poster`, shared with the
 * other Mastery apps; this file is what is Git's own: the words of each card, the Git-legend commit
 * graph in the terminal panel (grape main, cyan feature, coral fix, lime HEAD), and the logo.
 */

type Translate = (key: string) => string;

export interface RenderShareOptions {
    t: Translate;
    language: string;
}

/** The GitMastery branch mark from public/logo.svg, in a 24-unit box scaled to `size`. */
function mark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(6, 15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18, 6, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, 18, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(9, 9, 9, 0, Math.PI / 2);
    ctx.stroke();
    ctx.restore();
}

const THEME: PosterTheme = { colors: C, brandName: "Git Mastery", host: "gitmastery.me", drawMark: mark };

/* ─── Card content ─────────────────────────────────────────────────────────────────────────── */

function buildHero(card: ShareCard, t: Translate, language: string): PosterHero {
    const number = (value: number) => value.toLocaleString(language);
    switch (card.kind) {
        case "level": {
            const starLabel = t(`share.card.stars${Math.max(1, Math.min(3, card.stars))}`);
            return {
                kicker: fillTemplate(
                    t("share.card.levelKicker"),
                    { level: String(card.levelId), stage: card.stageName },
                    language,
                ),
                title: card.levelName,
                stars: { count: card.stars, label: starLabel },
                keycap: {
                    text: t(card.stageCleared ? "share.card.stageCleared" : "share.card.levelCleared"),
                    face: C.lime,
                    edge: C.limeEdge,
                },
                ticker: t("share.card.challenge"),
                art: {
                    kind: "custom",
                    path: `~/${card.stageId.toLowerCase()}/level-${card.levelId}`,
                    draw: (frame, body) => drawGraphArt(frame, body, { graph: card.graph, commands: card.commands }),
                },
            };
        }
        case "progress":
            return {
                kicker: fillTemplate(t("share.card.progressKicker"), { difficulty: card.difficultyName }, language),
                title: card.rankName,
                stats: [
                    {
                        value: `${number(card.levelsDone)}/${number(card.levelsTotal)}`,
                        label: t("share.card.levels"),
                        tone: C.lime,
                    },
                    { value: number(card.stars), label: t("share.card.stars"), tone: C.gold },
                    { value: number(card.score), label: t("share.card.points"), tone: C.ink },
                ],
                ticker: t("share.card.tagline"),
                art: {
                    kind: "rail",
                    path: "~/journey",
                    stations: card.stages,
                    current: card.currentStage,
                    currentLabel: "HEAD",
                },
            };
        case "certificate":
            return {
                kicker: t("share.card.courseComplete"),
                title: card.certificate.title,
                subtitle: card.holderName,
                stats: [
                    { value: number(card.certificate.levelsCertified), label: t("share.card.levels"), tone: C.lime },
                    { value: number(card.certificate.stagesTotal), label: t("share.card.stages"), tone: C.ink },
                ],
                keycap: { text: t("share.card.certified"), face: C.gold, edge: C.goldEdge },
                ticker: t("share.card.tagline"),
                art: {
                    kind: "rail",
                    path: `~/certificates/${card.certId}`,
                    stations: card.stages,
                    current: -1,
                    currentLabel: "HEAD",
                },
            };
        case "minigame":
            return {
                kicker: t("share.card.arcade"),
                title: card.gameName,
                // The score is the art; the column only carries the reward, if there is one.
                keycap: card.newBest ? { text: t("share.card.newBest"), face: C.lime, edge: C.limeEdge } : undefined,
                ticker: t("share.card.beatMyScore"),
                art: {
                    kind: "score",
                    path: `~/arcade/${card.gameId}`,
                    scoreLabel: t("share.card.score"),
                    score: number(card.score),
                    // A new high score is its own best; the keycap already says so.
                    best: card.newBest ? null : fillTemplate(t("share.card.bestScore"), { score: card.best }, language),
                },
            };
    }
}

/* ─── Commit graph ───────────────────────────────────────────────────────────────────────── */

const LANE_COLOR: Record<LaneRole, string> = { main: C.grapeHi, feature: C.cyan, fix: C.coral };
const PILL_FACE: Record<LaneRole, string> = { main: C.grape, feature: C.cyan, fix: C.coral };
const PILL_INK: Record<LaneRole, string> = { main: C.ink, feature: C.void, fix: C.void };

function laneCurve(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
    ctx.moveTo(x1, y1);
    const mid = (y1 + y2) / 2;
    ctx.bezierCurveTo(x1, mid, x2, mid, x2, y2);
}
function drawGraphArt(frame: Frame, body: Box, art: { graph: CardGraph | null; commands: string[] }) {
    const { ctx, spec, fonts } = frame;
    const scale = spec.term.path / 17;
    const mono = (size: number, weight = 400) => `${weight} ${Math.round(size * scale)}px ${fonts.mono}`;
    const promptHeight = art.commands.length > 0 ? 34 * scale : 0;

    if (!art.graph || art.graph.nodes.length === 0) {
        // No commits yet: the commands are the record of the level. Bottom-anchored like the app's
        // terminal, ending on an empty prompt with the lime block caret.
        const lineHeight = 34 * scale;
        const fit = Math.max(1, Math.floor(body.height / lineHeight) - 1);
        const lines = art.commands.slice(-Math.min(fit, 8));
        const font = mono(18);
        const x = body.x + 24 * scale;
        let y = body.y + body.height - lineHeight * 0.3 - lines.length * lineHeight;
        ctx.textAlign = "left";
        ctx.direction = "ltr";
        ctx.textBaseline = "alphabetic";
        for (const command of [...lines, ""]) {
            ctx.font = mono(18, 600);
            ctx.fillStyle = C.lime;
            ctx.fillText("$", body.x, y);
            if (command) {
                ctx.font = font;
                ctx.fillStyle = C.ink;
                ctx.fillText(truncateToWidth(command, body.width - (x - body.x), measurer(ctx, font)), x, y);
            } else {
                ctx.fillStyle = C.lime;
                ctx.fillRect(x, y - 15 * scale, 10 * scale, 19 * scale);
            }
            y += lineHeight;
        }
        return;
    }

    const area: Box = { ...body, height: body.height - promptHeight };
    // A row has to hold a branch pill, or the HEAD ring next to the commit below it, with air in
    // between. A tall headline can leave the story card's graph short, so it shows fewer commits
    // rather than squeezing rows until the labels overlap.
    const pillHeight = 26 * scale;
    const minRow = 32 * scale;
    const graph = trimCardGraph(art.graph, Math.floor(area.height / minRow - 0.5));
    const { via, laneCount } = routeMerges(graph);
    const laneW = Math.min(40 * scale, (area.width * 0.36) / laneCount);
    const radius = Math.min(11 * scale, laneW * 0.32 + 4);
    const rowH = Math.min(64 * scale, area.height / Math.max(1, graph.rows + (graph.truncated ? 0.5 : 0)));
    const top = area.y + (graph.truncated ? rowH * 0.5 : 0) + rowH / 2;
    const left = area.x + radius + 2 * scale;
    const xOf = (lane: number) => left + lane * laneW;
    const yOf = (row: number) => top + row * rowH;
    const stroke = Math.max(3, 4.5 * scale);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = stroke;

    // A lane change on a first-parent edge is a branch leaving its parent; on any other edge it is
    // a branch arriving in a merge. Leaving is drawn in the new lane, arriving in the lane it came from.
    const isBranchOff = (edge: CardGraphEdge) => edge.parentIndex === 0 && edge.fromLane !== edge.toLane;
    const edgeColor = (edge: CardGraphEdge) =>
        LANE_COLOR[graph.lanes[isBranchOff(edge) ? edge.fromLane : edge.toLane] ?? "feature"];

    // Older history continues above the card: a fading stub in the lane it leaves through.
    graph.edges.forEach((edge, index) => {
        if (edge.toRow !== -1) return;
        const route = via.get(index);
        const parentX = xOf(edge.toLane);
        const childX = xOf(edge.fromLane);
        const y = yOf(edge.fromRow);
        const gradient = ctx.createLinearGradient(0, area.y, 0, y);
        gradient.addColorStop(0, "rgba(0,0,0,0)");
        gradient.addColorStop(1, edgeColor(edge));
        ctx.strokeStyle = gradient;
        ctx.beginPath();
        if (edge.toLane === edge.fromLane) {
            ctx.moveTo(parentX, area.y);
            ctx.lineTo(childX, y);
        } else if (isBranchOff(edge)) {
            // The branch left before the card begins: fork at the top edge, then run down its own lane.
            const bend = Math.min(area.y + rowH * 0.5, y);
            ctx.moveTo(parentX, area.y);
            laneCurve(ctx, parentX, area.y, childX, bend);
            ctx.lineTo(childX, y);
        } else {
            // Merged from older history. Its own lane is taken further down, so it comes in on a lane of its own.
            const laneX = route === undefined ? parentX : xOf(route);
            ctx.moveTo(laneX, area.y);
            ctx.lineTo(laneX, y - rowH * 0.6);
            laneCurve(ctx, laneX, y - rowH * 0.6, childX, y);
        }
        ctx.stroke();
    });

    graph.edges.forEach((edge, index) => {
        if (edge.toRow === -1) return;
        const route = via.get(index);
        const parentX = xOf(edge.toLane);
        const parentY = yOf(edge.toRow);
        const childX = xOf(edge.fromLane);
        const childY = yOf(edge.fromRow);
        const bend = Math.min(rowH, childY - parentY);
        ctx.strokeStyle = edgeColor(edge);
        ctx.beginPath();
        if (edge.fromLane === edge.toLane) {
            ctx.moveTo(parentX, parentY);
            ctx.lineTo(childX, childY);
        } else if (isBranchOff(edge)) {
            // Branching off: curve out right after the parent, then run straight in the new lane.
            laneCurve(ctx, parentX, parentY, childX, parentY + bend);
            ctx.lineTo(childX, childY);
        } else if (route !== undefined) {
            // Merging in, but the parent's lane has other commits before the merge: running down it
            // would pass through them. Leave the parent at once and come down a lane of its own.
            const routeX = xOf(route);
            laneCurve(ctx, parentX, parentY, routeX, parentY + bend);
            ctx.lineTo(routeX, childY - bend);
            laneCurve(ctx, routeX, childY - bend, childX, childY);
        } else {
            // Merging in, from either side: run in the parent's lane, curve in just before the merge.
            ctx.moveTo(parentX, parentY);
            ctx.lineTo(parentX, childY - bend);
            laneCurve(ctx, parentX, childY - bend, childX, childY);
        }
        ctx.stroke();
    });
    ctx.restore();

    const labelX = left + (laneCount - 1) * laneW + radius + 18 * scale;
    const pillFont = mono(14, 600);
    const hashFont = mono(15);
    const messageFont = mono(16);

    for (const node of graph.nodes) {
        const x = xOf(node.lane);
        const y = yOf(node.row);
        const color = LANE_COLOR[graph.lanes[node.lane] ?? "feature"];

        // Node: a night disc with an accent ring and a small accent dot — the app's graph vocabulary.
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = C.night;
        ctx.fill();
        ctx.lineWidth = Math.max(3, 4 * scale);
        ctx.strokeStyle = node.isHead ? C.lime : color;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = node.isHead ? C.lime : color;
        ctx.fill();
        if (node.isHead) {
            ctx.beginPath();
            ctx.arc(x, y, radius + 6 * scale, 0, Math.PI * 2);
            ctx.lineWidth = 2 * scale;
            ctx.strokeStyle = C.lime;
            ctx.stroke();
        }

        // Labels: HEAD, branch pills, short hash, subject — what `git log --oneline --graph` prints.
        // The subject is the point of a commit, so everything else gives way to it: a commit with
        // more names than fit shows the important ones and a "+N" for the rest, and the hash is
        // the first thing to go on a crowded row.
        const limit = area.x + area.width;
        const gap = 8 * scale;
        ctx.font = hashFont;
        const hashWidth = ctx.measureText(node.shortId).width;
        ctx.font = messageFont;
        const messageWant = node.message ? Math.min(ctx.measureText(node.message).width, 120 * scale) : 0;
        const pillRoom = limit - labelX - messageWant;
        const pillWidth = (text: string) => {
            ctx.font = pillFont;
            return ctx.measureText(text).width + pillHeight * 0.84 + gap;
        };

        // On the checked-out commit, the checked-out branch comes straight after HEAD, like `HEAD -> main`.
        const names =
            node.isHead && graph.headBranch && node.branches.includes(graph.headBranch)
                ? [graph.headBranch, ...node.branches.filter(name => name !== graph.headBranch)]
                : node.branches;
        let used = node.isHead ? pillWidth("HEAD") : 0;
        const shown: string[] = [];
        for (const name of names) {
            const hiddenAfter = names.length - shown.length - 1;
            const need = pillWidth(name) + (hiddenAfter > 0 ? pillWidth(`+${hiddenAfter}`) : 0);
            if (used + need > pillRoom && (shown.length > 0 || node.isHead)) break;
            shown.push(name);
            used += pillWidth(name);
        }
        const hidden = names.length - shown.length;

        let cursor = labelX;
        if (node.isHead) cursor += pill(ctx, cursor, y, "HEAD", pillFont, C.lime, C.void, pillHeight) + gap;
        // A name too long for the row is shortened, leaving room for the "+N" and the subject after it.
        const plusWidth = hidden > 0 ? pillWidth(`+${hidden}`) : 0;
        for (const branch of shown) {
            const role = branchRole(branch);
            const textRoom = limit - cursor - pillHeight * 0.84 - gap - plusWidth - messageWant;
            const name = truncateToWidth(branch, Math.max(24 * scale, textRoom), measurer(ctx, pillFont));
            cursor += pill(ctx, cursor, y, name, pillFont, PILL_FACE[role], PILL_INK[role], pillHeight) + gap;
        }
        if (hidden > 0 && cursor + plusWidth - gap <= limit) {
            cursor += pill(ctx, cursor, y, `+${hidden}`, pillFont, C.line, C.ink, pillHeight) + gap;
        }

        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.direction = "ltr";
        ctx.font = hashFont;
        if (cursor + hashWidth + 12 * scale + messageWant <= limit) {
            ctx.fillStyle = C.gold;
            ctx.fillText(node.shortId, cursor, y + 1);
            cursor += hashWidth + 12 * scale;
        }
        ctx.font = messageFont;
        const room = limit - cursor;
        // A short subject is drawn whole; a long one is worth drawing cut short only with some room.
        if (node.message && room >= Math.min(messageWant, 40 * scale)) {
            // A subject typed in Persian or Hebrew reads right to left inside its own run.
            ctx.direction = /[\u0590-\u08FF]/.test(node.message) ? "rtl" : "ltr";
            ctx.fillStyle = C.inkSoft;
            ctx.fillText(truncateToWidth(node.message, room, measurer(ctx, messageFont)), cursor, y + 1);
        }
    }

    if (art.commands.length > 0) {
        // The command that finished the level, typed at the prompt.
        const command = art.commands[art.commands.length - 1]!;
        const y = body.y + body.height - promptHeight * 0.25;
        ctx.font = mono(17, 600);
        ctx.textBaseline = "alphabetic";
        ctx.textAlign = "left";
        ctx.direction = "ltr";
        ctx.fillStyle = C.lime;
        ctx.fillText("$", body.x, y);
        ctx.fillStyle = C.ink;
        const x = body.x + 22 * scale;
        ctx.fillText(truncateToWidth(command, body.width - (x - body.x), measurer(ctx, ctx.font)), x, y);
    }
}

/** Renders a social share card (not the certificate format). */
export async function renderShareCard(
    card: ShareCard,
    format: Exclude<ShareFormat, "certificate">,
    options: RenderShareOptions,
): Promise<HTMLCanvasElement> {
    return renderPoster(buildHero(card, options.t, options.language), format, THEME, options);
}

/** PNG for any format, including the course certificate itself. */
export async function renderShareImage(
    card: ShareCard,
    format: ShareFormat,
    options: RenderShareOptions,
): Promise<Blob> {
    if (format === "certificate") {
        if (card.kind !== "certificate") throw new Error("Only a course certificate has a certificate format");
        const canvas = await renderCertificate({
            name: card.holderName,
            certificate: card.certificate,
            certId: card.certId,
            issuedAt: new Date(card.issuedAt),
        });
        return canvasToBlob(canvas);
    }
    return canvasToBlob(await renderShareCard(card, format, options));
}
