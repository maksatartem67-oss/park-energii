import '@fontsource-variable/nunito'
import './style.css'
import { createSite } from './engine.js'
import cover from './chapters/cover.js'
import s40 from './chapters/s40.js'
import s41 from './chapters/s41.js'
import s42 from './chapters/s42.js'
import s43 from './chapters/s43.js'
import s44 from './chapters/s44.js'
import s45 from './chapters/s45.js'
import s46 from './chapters/s46.js'
import final from './chapters/final.js'

createSite((ctx) => [cover(ctx), s40(ctx), s41(ctx), s42(ctx), s43(ctx), s44(ctx), s45(ctx), s46(ctx), final(ctx)])
