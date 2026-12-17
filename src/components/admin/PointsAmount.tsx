import SharedPointsAmount from "@/components/PointsAmount";

/** Admin amounts use the same Figma points mark as the customer app. */
export function PointsAmount(props: { value: number | string; className?: string; iconClassName?: string; prefix?: string }) {
  return <SharedPointsAmount {...props} iconClassName={props.iconClassName ?? "h-3 w-3"} />;
}

export default PointsAmount;
