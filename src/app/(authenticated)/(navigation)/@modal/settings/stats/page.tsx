import { ChartNoAxesCombinedIcon } from "lucide-react"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { getTranscriptionStats } from "./actions"
import { OverviewCards } from "./components/overview-cards"
import { PerformanceChart } from "./components/performance-chart"
import { ModelUsage } from "./components/model-usage"
import { EstimateWithModel } from "./components/estimate-with-model"
import { PipelineHealth } from "./components/pipeline-health"

export const dynamic = "force-dynamic"

export default async function StatsPage() {
  const stats = await getTranscriptionStats()

  if (stats.overview.booksTranscribed === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ChartNoAxesCombinedIcon />
          </EmptyMedia>
          <EmptyTitle>No transcription data yet</EmptyTitle>
          <EmptyDescription>Process a book to see analytics here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full">
      <OverviewCards data={stats.overview} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ModelUsage data={stats.modelUsage} />
        <EstimateWithModel
          data={stats.modelUsage}
          medianBookAudioMinutes={stats.benchmarks.medianBookAudioMinutes}
        />
      </div>
      <PipelineHealth data={stats.pipelineHealth} />
      <PerformanceChart breakdown={stats.processingBreakdown} speed={stats.transcriptionSpeed} />
    </div>
  )
}
