import ContentTabStack from "@/src/components/nav/ContentTabStack";

export { unstable_settings } from "@/src/components/nav/ContentTabStack";

/** Discover starts with the logo row instead of a title. */
export default function HomeLayout() {
  return <ContentTabStack rootHeader={false} />;
}
