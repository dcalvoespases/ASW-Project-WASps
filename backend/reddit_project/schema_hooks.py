def reorder_vote_endpoints(result, generator, request, public):
    """
    Post-processing hook to reorder vote endpoints (save, upvote, downvote).
    """
    paths = result.get('paths', {})
    
    # We want to enforce this order for vote endpoints
    # 1. save
    # 2. upvote
    # 3. downvote
    
    # Create a new dictionary for paths
    new_paths = {}
    
    # Keep track of processed base paths to avoid duplication
    processed_bases = set()
    
    # Iterate over existing paths (which are likely sorted alphabetically)
    for key in paths.keys():
        # Check if this is a vote endpoint
        is_vote_endpoint = False
        base_path = None
        
        if key.endswith('/downvote/') or key.endswith('/upvote/') or key.endswith('/save/'):
            # Try to extract base path
            parts = key.rsplit('/', 2)
            if len(parts) >= 3:
                base_path = parts[0]
                is_vote_endpoint = True
        
        if is_vote_endpoint and base_path:
            if base_path in processed_bases:
                # Already processed this group, skip
                continue
            
            # Define the desired keys in order
            save_key = f"{base_path}/save/"
            upvote_key = f"{base_path}/upvote/"
            downvote_key = f"{base_path}/downvote/"
            
            # Insert them in the desired order if they exist
            if save_key in paths:
                new_paths[save_key] = paths[save_key]
            if upvote_key in paths:
                new_paths[upvote_key] = paths[upvote_key]
            if downvote_key in paths:
                new_paths[downvote_key] = paths[downvote_key]
            
            processed_bases.add(base_path)
        else:
            # Non-vote endpoint, just copy as is
            new_paths[key] = paths[key]

    result['paths'] = new_paths
    return result
