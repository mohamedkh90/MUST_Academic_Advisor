:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_files)).
:- use_module(library(http/json)).
:- ensure_loaded(inference_engine).
:- dynamic project_dir/1.
:- prolog_load_context(directory, Dir), assertz(project_dir(Dir)).
:- http_handler(root(.), index, [method(get)]).
:- http_handler(root('style.css'), style, [method(get)]).
:- http_handler(root('app.js'), javascript, [method(get)]).
:- http_handler(root('api/config'), config, [method(get)]).
:- http_handler(root('api/recommend'), advise, [method(post)]).
static_file(Name, Request) :- project_dir(Dir), directory_file_path(Dir, static, Static),
    directory_file_path(Static,Name,File), http_reply_file(File,[unsafe(true)],Request).
index(R) :- static_file('index.html',R).
style(R) :- static_file('style.css',R).
javascript(R) :- static_file('app.js',R).
config(_) :- project_dir(Dir), directory_file_path(Dir,'knowledge_base.json',Path),
    setup_call_cleanup(open(Path,read,S,[encoding(utf8)]),json_read_dict(S,KB),close(S)),
    put_dict(_{mode:prolog,engine:'Backward chaining'},KB,Data), reply_json_dict(Data).
advise(Request) :-
    (catch(http_read_json_dict(Request,Answers),_,fail), recommend(Answers,Result)
     -> reply_json_dict(Result)
     ; reply_json_dict(_{error:'Answer all nine questions with true or false.'},[status(400)])).
start(Port) :- http_server(http_dispatch,[port('127.0.0.1':Port)]), format('Prolog advisor: http://127.0.0.1:~w~n',[Port]).
main :- current_prolog_flag(argv, Args), (Args=[Arg|_] -> atom_number(Arg,Port);Port=8001), start(Port), thread_get_message(stop).
:- initialization(main, main).
