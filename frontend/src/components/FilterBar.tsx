import { Issue } from "../api";
import { displayStatuses, dueDateOptions, Filters, priorities, uniqueValues } from "../lib/issueUtils";
import { Input, Select } from "./ui/form";
import { Button } from "./ui/button";

interface Props {
  issues: Issue[];
  filters: Filters;
  search: string;
  onFiltersChange: (filters: Filters) => void;
  onSearchChange: (search: string) => void;
}

function FilterBar({ issues, filters, search, onFiltersChange, onSearchChange }: Props) {
  const owners = uniqueValues(issues.map((issue) => issue.owner));
  const customers = uniqueValues(issues.map((issue) => issue.customer));
  const projects = uniqueValues(issues.map((issue) => issue.project));

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="grid gap-3 lg:grid-cols-[minmax(240px,1.5fr)_repeat(6,minmax(130px,1fr))_auto]">
        <Input
          placeholder="Search title, customer, project, owner"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <FilterSelect value={filters.status} options={displayStatuses} placeholder="Status" onChange={(status) => onFiltersChange({ ...filters, status: status as Filters["status"] })} />
        <FilterSelect value={filters.priority} options={priorities} placeholder="Priority" onChange={(priority) => onFiltersChange({ ...filters, priority: priority as Filters["priority"] })} />
        <FilterSelect value={filters.owner} options={owners} placeholder="Owner" onChange={(owner) => onFiltersChange({ ...filters, owner })} />
        <FilterSelect value={filters.customer} options={customers} placeholder="Customer" onChange={(customer) => onFiltersChange({ ...filters, customer })} />
        <FilterSelect value={filters.project} options={projects} placeholder="Project" onChange={(project) => onFiltersChange({ ...filters, project })} />
        <Select value={filters.dueDate} onChange={(event) => onFiltersChange({ ...filters, dueDate: event.target.value as Filters["dueDate"] })}>
          {dueDateOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Button variant="outline" onClick={() => { onFiltersChange({ status: "", priority: "", owner: "", customer: "", project: "", dueDate: "all" }); onSearchChange(""); }}>
          Clear
        </Button>
      </div>
    </div>
  );
}

function FilterSelect({ value, options, placeholder, onChange }: { value: string; options: string[]; placeholder: string; onChange: (value: string) => void }) {
  return (
    <Select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </Select>
  );
}

export default FilterBar;
