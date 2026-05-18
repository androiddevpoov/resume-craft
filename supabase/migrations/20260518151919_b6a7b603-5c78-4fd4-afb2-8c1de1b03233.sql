
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "admins read all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  phone text,
  linkedin_url text,
  github_url text,
  portfolio_url text,
  location text,
  last_active_at timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles self select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles admin select" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "profiles self update" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles self insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Resumes
CREATE TABLE public.resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'My Resume',
  is_active boolean NOT NULL DEFAULT true,
  summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "resumes owner all" ON public.resumes FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "resumes admin read" ON public.resumes FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Helper: check resume ownership
CREATE OR REPLACE FUNCTION public.owns_resume(_resume_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.resumes WHERE id = _resume_id AND user_id = auth.uid())
$$;

-- Child tables generator pattern
CREATE TABLE public.resume_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  category text NOT NULL,
  skill_name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resume_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "skills owner all" ON public.resume_skills FOR ALL USING (public.owns_resume(resume_id)) WITH CHECK (public.owns_resume(resume_id));
CREATE POLICY "skills admin read" ON public.resume_skills FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.resume_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  company text,
  role text,
  location text,
  start_date text,
  end_date text,
  is_current boolean NOT NULL DEFAULT false,
  bullets text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resume_experience ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exp owner all" ON public.resume_experience FOR ALL USING (public.owns_resume(resume_id)) WITH CHECK (public.owns_resume(resume_id));
CREATE POLICY "exp admin read" ON public.resume_experience FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.resume_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  name text,
  tech_stack text,
  start_date text,
  end_date text,
  is_current boolean NOT NULL DEFAULT false,
  bullets text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resume_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "proj owner all" ON public.resume_projects FOR ALL USING (public.owns_resume(resume_id)) WITH CHECK (public.owns_resume(resume_id));
CREATE POLICY "proj admin read" ON public.resume_projects FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.resume_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  title text,
  date text,
  link_url text,
  bullets text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resume_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ach owner all" ON public.resume_achievements FOR ALL USING (public.owns_resume(resume_id)) WITH CHECK (public.owns_resume(resume_id));
CREATE POLICY "ach admin read" ON public.resume_achievements FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.resume_education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  institution text,
  degree text,
  field text,
  start_year text,
  end_year text,
  location text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resume_education ENABLE ROW LEVEL SECURITY;
CREATE POLICY "edu owner all" ON public.resume_education FOR ALL USING (public.owns_resume(resume_id)) WITH CHECK (public.owns_resume(resume_id));
CREATE POLICY "edu admin read" ON public.resume_education FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Exports log
CREATE TABLE public.resume_exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id uuid REFERENCES public.resumes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.resume_exports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exports owner insert" ON public.resume_exports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "exports owner select" ON public.resume_exports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "exports admin select" ON public.resume_exports FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER resumes_updated_at BEFORE UPDATE ON public.resumes
FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- New user trigger: create profile, default role, default resume
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_resume_id uuid;
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name',''));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  INSERT INTO public.resumes (user_id, title) VALUES (NEW.id, 'My Resume') RETURNING id INTO new_resume_id;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
