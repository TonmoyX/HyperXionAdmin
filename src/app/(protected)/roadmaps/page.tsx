'use client';
import { useState } from 'react';
import { EmptyState, PageHeader } from '@/components/ui';
import { MissionPicker } from '@/features/missions/MissionPicker';
import { RoadmapPanel } from '@/features/missions/RoadmapPanel';

export default function Page() {
  const [mission, setMission] = useState('');
  return (
    <>
      <PageHeader title="Roadmaps" description="Plan public and private work, dates, progress and visibility per mission." />
      <MissionPicker value={mission} onChange={setMission} />
      {mission ? <RoadmapPanel key={mission} missionId={mission} kind="roadmap" /> : <EmptyState title="Choose a mission to manage its roadmap" />}
    </>
  );
}
