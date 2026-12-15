-- Irreversible data repair: the original invalid relationships cannot be reconstructed.
UPDATE strategies s
SET folder_id = NULL
FROM folders f
WHERE s.folder_id = f.id
  AND s.user_id <> f.user_id;

UPDATE folders child
SET parent_folder_id = NULL
FROM folders parent
WHERE child.parent_folder_id = parent.id
  AND child.user_id <> parent.user_id;
