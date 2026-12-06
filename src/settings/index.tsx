import React from "react";
import Loading from "@shared/components/Loading";
import SettingCard from "./components/SettingCard";
import { useSettingsPage } from "./hooks/useSettingsPage";

const Settings: React.FC = () => {
  const {
    showNutrition,
    lichenEnabled,
    loading,
    saving,
    toggleNutrition,
    toggleLichen,
  } = useSettingsPage();

  if (loading) return <Loading className="mt-40" />;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-medium text-leaf-green-900 dark:text-leaf-green-100 mb-6">
        Settings
      </h1>
      <div className="flex flex-col gap-4">
        <SettingCard
          title="Show nutrition facts"
          description="Show per-serving calories and macros on recipes, and the nutrition fields when you add or edit a recipe."
          details={[
            "Turning this off only hides nutrition. Nothing is deleted, and it comes back when you turn it on.",
          ]}
          enabled={showNutrition}
          disabled={saving !== null}
          onToggle={toggleNutrition}
        />
        <SettingCard
          title="Connect to Lichen"
          description={
            <>
              Lichen is a notes app. When connected, your shopping list is kept
              in a note called &ldquo;Shopping List&rdquo; in your Lichen
              account. Adding, checking off and removing items here updates the
              note.
            </>
          }
          details={[
            "Elysia is the source of truth: changes you make to that note in Lichen are replaced the next time your list changes here.",
            "Turning this on creates the note from your current list.",
            "Disconnecting stops updates. The note stays in Lichen, where you can edit or delete it.",
          ]}
          enabled={lichenEnabled}
          disabled={saving !== null}
          onToggle={toggleLichen}
        />
      </div>
    </div>
  );
};

export default Settings;
