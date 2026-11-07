-- Contact enquiries are written only by the server (service_role); browsers get no table access.
REVOKE ALL ON public.contact_submissions FROM anon, authenticated;
