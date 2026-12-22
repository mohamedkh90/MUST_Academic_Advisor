:- ensure_loaded(knowledge_base).
:- use_module(library(lists)).
% Backward chaining: prove a requested fact from answers or derived rules.
known(Fact, Facts) :- memberchk(Fact, Facts), !.
known(Fact, Facts) :- derived(_, Conditions, Fact), prove_all(Conditions, Facts), !.
prove_all([], _).
prove_all([F|Rest], Facts) :- known(F, Facts), prove_all(Rest, Facts).

valid_answers(Answers) :-
    is_dict(Answers), dict_pairs(Answers, _, Pairs),
    findall(Q, question(Q), Qs), sort(Qs, Expected),
    pairs_keys(Pairs, Keys), Keys == Expected,
    forall(member(_-V, Pairs), memberchk(V, [true,false])).
:- use_module(library(pairs)).
program_result(Facts, P, Result) :-
    findall(W, rule(_, _, P, W, _), AllWeights), sum_list(AllWeights, Max),
    findall(_{id:Id,reason:Reason,weight:W},
       (rule(Id, Conditions, P, W, Reason), prove_all(Conditions,Facts)), Matches),
    findall(V, (member(M,Matches), get_dict(weight,M,V)), Weights), sum_list(Weights, Score),
    Result = _{id:P,score:Score,max_score:Max,matches:Matches}.
recommend(Answers, Result) :-
    valid_answers(Answers),
    dict_pairs(Answers, _, Pairs), findall(Q, member(Q-true,Pairs), Facts),
    findall(R, (program(P), program_result(Facts,P,R)), Results),
    findall(S, (member(R,Results),get_dict(score,R,S)), Scores), max_list(Scores,Best),
    findall(P, (Best > 0, member(R,Results),get_dict(score,R,Best),get_dict(id,R,P)), Winners),
    (Winners=[] -> Status=insufficient ; Winners=[_] -> Status=recommended ; Status=tie),
    findall(F, (derived(_,_,F), known(F,Facts)), Inferred0), sort(Inferred0,Inferred),
    Result = _{results:Results,winners:Winners,status:Status,inferred:Inferred}.
