import FeedSection from "../components/posts/FeedSection";
import ProfileSummaryCard from "../components/profile/ProfileSummaryCard";

function DashboardPage() {
  return (
    <div className="mx-auto grid max-w-3xl gap-8 xl:max-w-6xl xl:grid-cols-[minmax(0,1fr)_20rem]">
      <FeedSection />

      <aside aria-label="Your profile" className="hidden xl:block">
        <div className="sticky top-8 flex flex-col gap-4">
          <ProfileSummaryCard />
          <p className="px-2 text-xs text-ink-faint">
            90+ · Football talk that never stops at the whistle.
          </p>
        </div>
      </aside>
    </div>
  );
}

export default DashboardPage;
