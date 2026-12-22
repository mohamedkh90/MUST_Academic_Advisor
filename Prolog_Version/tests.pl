:- begin_tests(advisor).
:- ensure_loaded(inference_engine).
answers(Yes, A) :- findall(Q-V,(question(Q),(memberchk(Q,Yes)->V=true;V=false)),Pairs),dict_create(A,answers,Pairs).
test(ai) :- answers([data,math,intelligent],A),recommend(A,R),get_dict(winners,R,[ai]),get_dict(results,R,[First|_]),get_dict(score,First,9).
test(cs) :- answers([coding,algorithms,systems],A),recommend(A,R),get_dict(winners,R,[cs]).
test(is) :- answers([database,business,analysis],A),recommend(A,R),get_dict(winners,R,[is]).
test(tie) :- answers([data,coding],A),recommend(A,R),get_dict(status,R,tie).
test(no_evidence) :- answers([],A),recommend(A,R),get_dict(status,R,insufficient).
test(invalid,[fail]) :- recommend(_{data:true},_).
:- end_tests(advisor).
