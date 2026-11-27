import { Suspense } from 'react'
import SiteHeader from '@/components/vigil/SiteHeader'
import ProgressRail from '@/components/vigil/ProgressRail'
import Lamp from '@/components/vigil/Lamp'
import Ordeal from '@/components/vigil/Ordeal'
import Resume from '@/components/vigil/Resume'
import SoundNotice from '@/components/vigil/SoundNotice'
import Letterbox from '@/components/vigil/Letterbox'
import Rest from '@/components/vigil/Rest'
import Reperes from '@/components/vigil/Reperes'
import { AtmosphereStage, FlameLayer, GlDust } from '@/components/vigil/gl/lazy'
import Prologue from '@/components/vigil/Prologue'
import ChTerre from '@/components/vigil/ChTerre'
import ChEtau from '@/components/vigil/ChEtau'
import ChFeu from '@/components/vigil/ChFeu'
import ChPromesse from '@/components/vigil/ChPromesse'
import ChPrabhakaran from '@/components/vigil/ChPrabhakaran'
import ChMaaveerar from '@/components/vigil/ChMaaveerar'
import ChJuillet from '@/components/vigil/ChJuillet'
import ChMullivaikkal from '@/components/vigil/ChMullivaikkal'
import ReadingControls from '@/components/vigil/ReadingControls'
import ChPatrie from '@/components/vigil/ChPatrie'
import ChSymboles from '@/components/vigil/ChSymboles'
import ChAube from '@/components/vigil/ChAube'
import Epilogue from '@/components/vigil/Epilogue'

export default function Home() {
  return (
    <>
      <SiteHeader />
      <ProgressRail />
      {/* a reader who was here before is offered their place back, never moved */}
      <Resume />
      {/* a first visit is told, once, before any sound: headphones on, your own volume */}
      <SoundNotice />
      {/* the reader carries the lamp; the vignette is the dark beyond its reach */}
      <Lamp />
      {/* dust hanging in the room, seen only where the lamp finds it */}
      <GlDust intensity={0.9} />
      {/* every flame on the page, drawn by one shader */}
      <FlameLayer />
      {/* the air in every chapter, drawn by one more */}
      <AtmosphereStage />
      {/* how heavy the chapter under the reader is right now */}
      <Ordeal />
      {/* the frame narrows to scope while a title card holds the screen */}
      <Letterbox />
      {/* a chapter the reader is not in holds still */}
      <Rest />
      <div aria-hidden="true" className="vignette pointer-events-none fixed inset-0 z-[86]" />
      {/* Each chapter is its own Suspense boundary. Nothing here ever suspends: the boundary is there so that React
          hydrates the page a chapter at a time, in slices that give way to the reader's hand, instead of in one
          task that held the main thread for the whole page. The opening is hydrated first, with the frame. */}
      <main>
        <Prologue />
        <ReadingControls />
        <Suspense><ChTerre /></Suspense>
        <Suspense><ChEtau /></Suspense>
        <Suspense><ChFeu /></Suspense>
        <Suspense><ChPromesse /></Suspense>
        <Suspense><ChJuillet /></Suspense>
        <Suspense><ChMullivaikkal /></Suspense>
        {/* after Mullivaikkal, the landmarks (the places, the symbols, the day of remembrance, a figure),
            then the dawn, then the lamp the reader lights, then the credits (Epilogue) */}
        <Suspense>
          <Epilogue>
            <Reperes items={{
              patrie: <Suspense><ChPatrie /></Suspense>, symboles: <Suspense><ChSymboles /></Suspense>,
              maaveerar: <Suspense><ChMaaveerar /></Suspense>, prabhakaran: <Suspense><ChPrabhakaran /></Suspense>,
            }} />
            <Suspense><ChAube /></Suspense>
          </Epilogue>
        </Suspense>
      </main>
    </>
  )
}
