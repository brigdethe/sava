import { useMemo } from "react";
import { LiveTuneController } from "./LiveTuneController.jsx";
import pose from "../data/category-statue-pose.json";
import phonePose from "../data/category-statue-phone-pose.json";

const targets = [{ id: "category-statue", label: "DR statue" }];
const knobs = [
  { key: "size", label: "Size", min: 0.3, max: 3, step: 0.01, fineStep: 0.01 },
  {
    key: "x",
    label: "Horizontal",
    min: -60,
    max: 60,
    step: 0.5,
    fineStep: 0.5,
  },
  { key: "y", label: "Vertical", min: -500, max: 500, step: 1, fineStep: 1 },
  {
    key: "finalTilt",
    label: "Tilt",
    min: -45,
    max: 45,
    step: 0.5,
    fineStep: 0.5,
  },
];
const defaults = {
  "category-statue": { profiles: { phone: phonePose, desktop: pose } },
};

export default function CategoryStatueController({ onPose }) {
  const onValues = useMemo(
    () => (values) =>
      onPose({ ...phonePose, ...values["category-statue"]?.profiles?.phone }),
    [onPose],
  );
  return (
    <div hidden>
    <LiveTuneController
      targets={targets}
      knobs={knobs}
      defaults={defaults}
      onValues={onValues}
    />
    </div>
  );
}
