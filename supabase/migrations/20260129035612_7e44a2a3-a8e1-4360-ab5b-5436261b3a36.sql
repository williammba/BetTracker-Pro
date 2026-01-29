-- Improve handle_new_user function with explicit validation
-- SECURITY DEFINER is required here to bypass RLS for auto-profile creation
-- This is safe because it only uses NEW.id from auth.users (not user input)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Explicit validation that NEW.id is not null
  IF NEW.id IS NULL THEN
    RAISE EXCEPTION 'User ID cannot be null';
  END IF;
  
  -- Insert profile with validated user_id
  INSERT INTO public.profiles (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$;

-- Add comment explaining why SECURITY DEFINER is required
COMMENT ON FUNCTION public.handle_new_user() IS 
'Auto-creates a profile when a new user signs up. Uses SECURITY DEFINER to bypass 
RLS policies on profiles table. This is safe because it only uses NEW.id from 
auth.users (system-controlled, not user input). DO NOT modify this function to 
accept user-controlled parameters without thorough security review.';