import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "../lib/utils";
import { Input } from "./ui/form";

interface Props {
  tags: string[];
  selectedTags: string[];
  onChange: (tags: string[]) => void;
}

function TagMultiSelect({ tags, selectedTags, onChange }: Props) {
  const [query, setQuery] = useState("");
  const filteredTags = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tags.filter((tag) => !needle || tag.toLowerCase().includes(needle));
  }, [query, tags]);

  function toggleTag(tag: string) {
    if (selectedTags.includes(tag)) {
      onChange(selectedTags.filter((item) => item !== tag));
    } else {
      onChange([...selectedTags, tag]);
    }
  }

  return (
    <div className="grid gap-2 rounded-md border border-[#dbe5cf] bg-[#fbfcf7] p-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#545D49]" size={15} />
        <Input
          className="pl-8"
          placeholder="Search tags..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedTags.map((tag) => (
            <button
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-[#186105] px-2 py-1 text-xs font-medium text-white"
              onClick={() => toggleTag(tag)}
              type="button"
            >
              {tag}
              <X size={12} />
            </button>
          ))}
        </div>
      )}
      <div className="max-h-28 overflow-y-auto">
        <div className="flex flex-wrap gap-1">
          {filteredTags.map((tag) => {
            const selected = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                className={cn(
                  "rounded-full border px-2 py-1 text-xs font-medium transition-colors",
                  selected
                    ? "border-[#186105] bg-[#e8f4df] text-[#186105]"
                    : "border-[#dbe5cf] bg-white text-[#545D49] hover:border-[#57A735] hover:text-[#186105]",
                )}
                onClick={() => toggleTag(tag)}
                type="button"
              >
                {tag}
              </button>
            );
          })}
          {filteredTags.length === 0 && <span className="px-1 py-2 text-xs text-[#545D49]">No matching tags</span>}
        </div>
      </div>
    </div>
  );
}

export default TagMultiSelect;
