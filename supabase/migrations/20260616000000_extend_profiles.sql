-- Alter profiles table to add new columns
alter table public.profiles
add column if not exists university text,
add column if not exists degree text,
add column if not exists graduation_year integer,
add column if not exists bio text,
add column if not exists linkedin_url text,
add column if not exists github_url text,
add column if not exists resume_url text,
add column if not exists profile_completion_percentage integer default 0;

-- Create a helper function to calculate the completion percentage based on the 7 new columns
create or replace function public.calculate_profile_completion(
  univ text,
  deg text,
  grad_year integer,
  biography text,
  linkedin text,
  github text,
  resume text
) returns integer as $$
declare
  total_fields integer := 7;
  filled_fields integer := 0;
begin
  if univ is not null and univ != '' then filled_fields := filled_fields + 1; end if;
  if deg is not null and deg != '' then filled_fields := filled_fields + 1; end if;
  if grad_year is not null then filled_fields := filled_fields + 1; end if;
  if biography is not null and biography != '' then filled_fields := filled_fields + 1; end if;
  if linkedin is not null and linkedin != '' then filled_fields := filled_fields + 1; end if;
  if github is not null and github != '' then filled_fields := filled_fields + 1; end if;
  if resume is not null and resume != '' then filled_fields := filled_fields + 1; end if;

  return (filled_fields * 100) / total_fields;
end;
$$ language plpgsql immutable;

-- Create a trigger function that sets profile_completion_percentage automatically before write
create or replace function public.set_profile_completion()
returns trigger as $$
begin
  new.profile_completion_percentage := public.calculate_profile_completion(
    new.university,
    new.degree,
    new.graduation_year,
    new.bio,
    new.linkedin_url,
    new.github_url,
    new.resume_url
  );
  return new;
end;
$$ language plpgsql;

-- Bind the trigger BEFORE INSERT OR UPDATE
drop trigger if exists trg_set_profile_completion on public.profiles;
create trigger trg_set_profile_completion
  before insert or update on public.profiles
  for each row execute procedure public.set_profile_completion();

-- Update existing profiles (if any) to calculate their initial completion percentage
update public.profiles
set profile_completion_percentage = public.calculate_profile_completion(
  university,
  degree,
  graduation_year,
  bio,
  linkedin_url,
  github_url,
  resume_url
);
