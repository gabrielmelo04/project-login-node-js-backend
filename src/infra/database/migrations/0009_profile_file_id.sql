ALTER TABLE users
ADD COLUMN profile_file_id varchar(40) REFERENCES files(id) ON DELETE
SET NULL;