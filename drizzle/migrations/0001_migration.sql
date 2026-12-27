INSERT INTO public.user_roles (user_id, role)
VALUES ('d4c54631-7b7e-4572-a67a-09a6c3959c21', 'super_admin')
ON CONFLICT (user_id, role) DO NOTHING;