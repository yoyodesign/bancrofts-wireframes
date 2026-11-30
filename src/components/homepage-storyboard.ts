import { html, type TemplateResult } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import { Light } from '../base'
import { arrowIcon, mediaPlaceholder, videoPlaceholder } from './utils'

interface Scene { id: string; caption: string }

/** The hero is still a scroll-driven scene, but cut down to a single beat (per the
 *  homepage concept): it opens on the school's line and ends on the "Where will your
 *  journey begin?" choice. Everything else that used to be a beat (results, the Head's
 *  welcome, Life at Bancroft's) is now an ordinary section in the normal document flow
 *  below, matching the concept's component structure. */
const SCENES: Scene[] = [
  { id: 'hero-open', caption: 'Watercolour illustration of the school, revealed as you scroll.' },
  { id: 'hero-journey', caption: 'Illustration settles behind the choice of entry point.' },
]

/** Scroll-distance weight of each state, in units of one viewport height (100svh). The
 *  opening state is short so the first scroll input visibly moves things on; the closing
 *  choice holds for a full screen before the stage releases into the sections below. */
const SCENE_WEIGHTS = [0.6, 1]
const TOTAL_WEIGHT = SCENE_WEIGHTS.reduce((sum, w) => sum + w, 0)
const BOUNDARIES = SCENE_WEIGHTS.reduce<number[]>((acc, w) => [...acc, acc[acc.length - 1] + w / TOTAL_WEIGHT], [0])

const btnPrimary = 'inline-flex items-center rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2'
const btnSecondary = 'inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2'
const textLink = 'inline-flex items-center text-sm font-medium text-gray-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2'
const h2 = 'text-2xl font-semibold text-gray-900 sm:text-3xl xl:text-4xl'

interface Quote { text: string; who: string }
const QUOTES: Quote[] = [
  { text: 'Within a term, she wasn’t just settled. She’d found her people.', who: 'Year 7 parent' },
  { text: 'Wireframe note: second family quote to be supplied by the school.', who: 'Parent' },
  { text: 'Wireframe note: third family quote to be supplied by the school.', who: 'Parent' },
]

/** Bespoke homepage, matching the homepage concept's layout and component order:
 *
 *   1. Scrolling hero (one beat): "A London school where children grow" -> "Where will
 *      your journey begin?" with the 7+ / 11+ / 16+ entry buttons.
 *   2. Intro paragraph + "Getting to Bancroft's" link.
 *   3. Media pair (large image, smaller overlapping image).
 *   4. Results that speak for themselves.
 *   5. Decorative illustration (right).
 *   6. A welcome from our Head (video left, copy right).
 *   7. Life at Bancroft's (rotating family quotes).
 *   8. Decorative illustration (left).
 *   9. Latest news (intro column + two article cards).
 *  10. "See Bancroft's for yourself" visit promo.
 *
 *  Content-and-structure wireframe, not a visual mockup: grey placeholders and captions
 *  stand in for the concept's watercolour illustration, photography and video.
 *
 *  THE HERO MECHANIC — sticky + scroll-position, not scroll-jacking: a tall track holds
 *  one `position: sticky` stage; its two states are absolutely-stacked panels crossfaded
 *  by opacity as scroll progresses through the track. Scrolling stays fully native.
 *
 *  Every CTA id an existing user-journey walkthrough depends on (cta-home-prep,
 *  cta-home-senior, cta-home-sixth-form, cta-home-school-life-promo,
 *  cta-home-news-article) is kept on its natural equivalent element here. */
@customElement('wf-homepage-storyboard')
export class WfHomepageStoryboard extends Light {
  @state() private activeScene = 0
  @state() private welcomePlaying = false
  @state() private activeQuote = 0

  firstUpdated() {
    window.addEventListener('scroll', this.onScroll, { passive: true })
    this.onScroll()
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    window.removeEventListener('scroll', this.onScroll)
  }

  private track(): HTMLElement | null {
    return this.querySelector('#storyboard-track')
  }

  /** Pixels the sticky header occupies (--wf-bar-h for the walkthrough bar, plus its own
   *  4rem) — the stage pins just below it, not at the bare viewport top. */
  private headerOffset(): number {
    const barH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--wf-bar-h')) || 0
    return barH + 64
  }

  private onScroll = () => {
    const el = this.track()
    if (!el) return
    const header = this.headerOffset()
    const rect = el.getBoundingClientRect()
    const stageH = window.innerHeight - header
    const total = rect.height - stageH
    const progress = total <= 0 ? 0 : Math.min(1, Math.max(0, (header - rect.top) / total))
    let i = 0
    for (let j = SCENES.length - 1; j >= 0; j--) {
      if (progress >= BOUNDARIES[j]) { i = j; break }
    }
    if (i !== this.activeScene) this.activeScene = i
  }

  /** One absolutely-stacked, full-stage panel. Opacity crossfade with pointer-events
   *  toggled alongside, so the inactive panel's links can't be tabbed or clicked into. */
  private panel(i: number, body: TemplateResult): TemplateResult {
    const active = this.activeScene === i
    return html`
      <div aria-hidden=${!active} class="absolute inset-0 flex flex-col bg-gray-200 transition-opacity duration-500 ${active ? 'opacity-100' : 'pointer-events-none opacity-0'}">
        <div class="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8 text-center">
          ${body}
          <p class="mt-6 text-center text-xs italic text-gray-500">${SCENES[i].caption}</p>
        </div>
      </div>`
  }

  private entryButton(id: string, href: string, title: string, sub: string) {
    return html`
      <a id=${id} href=${href}
        class="flex w-56 shrink-0 snap-center flex-col items-center justify-center rounded-lg bg-gray-800 px-4 py-6 text-center text-white ring-4 ring-gray-400/60 hover:bg-gray-900 focus:outline-none focus-visible:ring-gray-900 sm:w-auto xl:py-10">
        <span class="text-xl font-medium xl:text-2xl">${title}</span>
        <span class="mt-1 text-xs font-medium uppercase tracking-wider text-gray-300">${sub}</span>
      </a>`
  }

  private hero() {
    return html`
      <!-- Full-bleed breakout: <main> is mx-auto max-w-[1600px]; left-1/2 plus a -50% transform
           re-centres the stage on the viewport so the scene runs edge to edge. Only the top
           margin is cancelled (main's own padding) - the sections below follow in normal flow. -->
      <div class="relative left-1/2 w-screen -translate-x-1/2 -mt-12 sm:-mt-16">
        <div id="storyboard-track" class="relative" style="height: calc(${TOTAL_WEIGHT + 1} * 100svh)">
          <div class="sticky top-[calc(var(--wf-bar-h)+4rem)] h-[calc(100svh-var(--wf-bar-h)-4rem)] w-full overflow-hidden">

            ${this.panel(0, html`
              <h1 class="text-3xl font-semibold text-gray-900 sm:text-4xl lg:text-6xl">A London school where children grow</h1>
              <p class="mt-4 max-w-xl text-base text-gray-600 sm:text-lg xl:mt-6 xl:text-xl">Academic strength, warmth and community since 1737.</p>
              <div class="mt-8 flex animate-bounce flex-col items-center gap-2 text-gray-400 xl:mt-14">
                <span class="text-xs font-medium uppercase tracking-wide">Scroll to discover</span>
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>
              </div>
            `)}

            <!-- Closing state - the choice of entry point. Buttons scroll sideways on narrow
                 screens rather than stacking, so the stage stays one screen tall. -->
            ${this.panel(1, html`
              <h2 class="text-3xl font-semibold text-gray-900 sm:text-4xl xl:text-6xl">Where will your <em>journey</em> begin?</h2>
              <p class="mt-3 text-gray-600 xl:mt-5 xl:text-xl">Three entry points, one community from 7 to 18.</p>
              <span aria-hidden="true" class="mt-6 block h-px w-14 bg-gray-400 xl:mt-10"></span>
              <div class="mt-6 flex w-full max-w-3xl snap-x gap-4 overflow-x-auto px-2 pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 xl:mt-10 xl:max-w-5xl xl:gap-8">
                ${this.entryButton('cta-home-prep', 'prep.html', '7+ Prep', 'Ages 7 to 11')}
                ${this.entryButton('cta-home-senior', 'senior.html', '11+ Senior', 'Ages 11 to 16')}
                ${this.entryButton('cta-home-sixth-form', 'sixth-form.html', '16+ Sixth Form', 'The final two years')}
              </div>
            `)}

          </div>
        </div>
      </div>`
  }

  private illustration(side: 'left' | 'right') {
    return html`
      <div class="flex ${side === 'right' ? 'justify-end' : 'justify-start'}">
        ${mediaPlaceholder(`Decorative watercolour illustration (${side})`, 'aspect-[4/3]', 'w-1/2 max-w-sm sm:w-1/3')}
      </div>`
  }

  render() {
    const q = QUOTES[this.activeQuote]
    return html`
      ${this.hero()}

      <div class="mt-16 space-y-20 sm:mt-24 sm:space-y-28">

        <!-- 2. Intro -->
        <section class="mx-auto max-w-3xl text-center">
          <p class="text-lg text-gray-700 sm:text-xl xl:text-2xl">An independent, co-educational day school for ages 7 to 18 in Woodford Green, North East London. On the edge of Epping Forest, within easy reach of the City, Bancroft’s combines academic ambition with a genuinely warm community.</p>
          <a id="cta-home-getting-here" href="getting-to-bancrofts.html" class="${textLink} mt-6">Getting to Bancroft’s ${arrowIcon()}</a>
        </section>

        <!-- 3. Media pair - a large image with a smaller one overlapping its lower right. -->
        <section aria-label="Life at the school in pictures" class="relative mx-auto max-w-5xl pb-16 sm:pb-24">
          <div class="w-4/5 sm:w-2/3">
            ${mediaPlaceholder('A smiling teacher during a house performing arts competition', 'aspect-[3/2]')}
          </div>
          <div class="absolute bottom-0 right-0 w-2/5 sm:w-1/3">
            ${mediaPlaceholder('A music teacher encouraging a pupil at the drum kit', 'aspect-[3/4]', 'ring-8 ring-white')}
          </div>
        </section>

        <!-- 4. Results -->
        <section class="mx-auto max-w-2xl text-center">
          <h2 class=${h2}>Results that speak for themselves</h2>
          <p class="mt-4 text-gray-600 sm:text-lg">Year after year, 85% of our leavers win places at top-25% universities.</p>
          <div class="mt-6 flex flex-wrap justify-center gap-3">
            <a id="cta-home-academic-promo" href="results-destinations.html" class=${btnPrimary}>Our academic results</a>
            <a id="cta-home-rankings-promo" href="about-awards-recognition.html" class=${btnSecondary}>Awards &amp; recognition</a>
          </div>
        </section>

        <!-- 5. Illustration -->
        ${this.illustration('right')}

        <!-- 6. Head's welcome - video left, copy right (stacks on mobile). -->
        <section class="grid items-center gap-8 md:grid-cols-12">
          <div class="md:col-span-5">
            ${videoPlaceholder(this.welcomePlaying ? 'Playing: Alex, Head of Bancroft’s, introduces the school' : 'Alex, Head of Bancroft’s, in the quad', () => { this.welcomePlaying = true }, 'aspect-[4/5]')}
          </div>
          <div class="md:col-span-6 md:col-start-7">
            <h2 class="text-sm font-medium uppercase tracking-wider text-gray-500">A welcome from our Head</h2>
            <p class="mt-4 text-2xl font-medium text-gray-900 sm:text-3xl">Watch Alex introduce Bancroft’s, and hear what makes our school community so special.</p>
            <a id="cta-home-welcome-read" href="about-welcome.html" class="${btnSecondary} mt-6">Read the Head’s welcome</a>
          </div>
        </section>

        <!-- 7. Life at Bancroft's - rotating quotes (auto-advance in the concept; manual dots here). -->
        <section class="mx-auto max-w-3xl text-center">
          <h2 class=${h2}>Life at Bancroft’s</h2>
          <p class="mt-3 text-gray-600">Don’t take our word for it. Hear it from the families who know us best.</p>
          <figure class="mt-8 min-h-32">
            <blockquote class="text-xl font-medium text-gray-900 sm:text-2xl xl:text-3xl">&ldquo;${q.text}&rdquo;</blockquote>
            <figcaption class="mt-3 text-xs font-medium uppercase tracking-wider text-gray-500">${q.who}</figcaption>
          </figure>
          <div class="mt-4 flex justify-center gap-1">
            ${QUOTES.map((_, i) => html`
              <button type="button" aria-label="Show quote ${i + 1}" aria-current=${this.activeQuote === i ? 'true' : 'false'}
                @click=${() => { this.activeQuote = i }}
                class="flex h-11 w-11 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900">
                <span class="h-2.5 w-2.5 rounded-full ${this.activeQuote === i ? 'bg-gray-900' : 'bg-gray-300'}"></span>
              </button>`)}
          </div>
          <a id="cta-home-school-life-promo" href="school-life.html" class="${btnPrimary} mt-4">Go to Parents &amp; Community</a>
        </section>

        <!-- 8. Illustration -->
        ${this.illustration('left')}

        <!-- 9. Latest news - intro column, then two article cards. -->
        <section class="grid gap-8 md:grid-cols-12">
          <div class="md:col-span-4">
            <span aria-hidden="true" class="block h-px w-full bg-gray-300"></span>
            <h2 class="${h2} mt-6">Latest news</h2>
            <p class="mt-3 text-gray-600">There’s always a lot going on here at Bancroft’s. From exciting plays to thrilling sports matches.</p>
            <a id="cta-home-news-all" href="news.html" class="${btnSecondary} mt-6">See all news</a>
          </div>
          ${[
            { id: 'cta-home-news-article', href: 'news-article-a.html', meta: '4th November 2026 / Whole school', title: 'Runner-Up in Cambridge Essay Competition', img: 'Pupil holding a competition certificate' },
            { id: 'cta-home-news-article-2', href: 'news-article-b.html', meta: '14th October 2026 / Whole school', title: 'Success in the Martha Mills Young Writers’ Prize', img: 'Pupils at a writing prize event' },
          ].map((n) => html`
            <article class="md:col-span-4">
              <a id=${n.id} href=${n.href} class="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2">
                ${mediaPlaceholder(n.img, 'aspect-[4/3]')}
                <p class="mt-4 text-xs font-medium uppercase tracking-wider text-gray-500">${n.meta}</p>
                <h3 class="mt-2 text-lg font-semibold text-gray-900 group-hover:underline">${n.title}</h3>
              </a>
            </article>`)}
        </section>

        <!-- 10. Visit promo - full-width image with the invitation centred over it. -->
        <section id="visit" class="relative overflow-hidden rounded-lg">
          ${mediaPlaceholder('The quad, illustrated', 'aspect-[4/5] sm:aspect-[21/9]', '', 'rounded-lg')}
          <div class="absolute inset-0 flex items-center justify-center p-6">
            <div class="max-w-xl rounded-lg bg-white/90 p-6 text-center sm:p-10">
              <h2 class=${h2}>See Bancroft’s for yourself</h2>
              <p class="mt-3 text-gray-600">The best way to know if Bancroft’s is right for your child is to visit. Meet our pupils and staff, explore the grounds and feel the community first-hand.</p>
              <a id="cta-home-visit" href="book-a-visit.html" class="${btnPrimary} mt-6">Book a visit</a>
            </div>
          </div>
        </section>

      </div>`
  }
}
