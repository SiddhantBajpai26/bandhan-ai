ALTER TABLE public.vendors DROP CONSTRAINT vendors_status_check;
ALTER TABLE public.vendors ADD CONSTRAINT vendors_status_check CHECK (status IN ('In discussion', 'Contract sent', 'Booked', 'Delivered', 'Cancelled'));
